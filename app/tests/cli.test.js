import {execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

describe('CLI synopsis forms', () => {
    test('supports grep PATTERN FILE with one pattern, one file, and no flags', () => {
        withTempDir((tempDir) => {
            const inputFile = join(tempDir, 'input.txt');
            writeFileSync(inputFile, 'alpha\nneedle here\nomega\n', 'utf8');

            const output = execFileSync(process.execPath, [
                'app/main.js',
                'needle',
                inputFile,
            ], {
                cwd: process.cwd(),
                encoding: 'utf8',
            });

            expect(output).toBe('needle here\n');
        });
    });

    test('treats extra operands after PATTERN as files', () => {
        withTempDir((tempDir) => {
            const firstFile = join(tempDir, 'first.txt');
            const secondFile = join(tempDir, 'second.txt');
            writeFileSync(firstFile, 'needle in first\n', 'utf8');
            writeFileSync(secondFile, 'needle in second\n', 'utf8');

            const output = execFileSync(process.execPath, [
                'app/main.js',
                'needle',
                firstFile,
                secondFile,
            ], {
                cwd: process.cwd(),
                encoding: 'utf8',
            });

            expect(output).toBe(`${firstFile}:needle in first\n${secondFile}:needle in second\n`);
        });
    });

    test('supports -v to print non-matching lines', () => {
        withTempDir((tempDir) => {
            const inputFile = join(tempDir, 'input.txt');
            writeFileSync(inputFile, 'alpha\nneedle here\nomega\n', 'utf8');

            const output = execFileSync(process.execPath, [
                'app/main.js',
                '-v',
                'needle',
                inputFile,
            ], {
                cwd: process.cwd(),
                encoding: 'utf8',
            });

            expect(output).toBe('alpha\nomega\n');
        });
    });

    test('supports --invert-match with -c to count non-matching lines', () => {
        withTempDir((tempDir) => {
            const inputFile = join(tempDir, 'input.txt');
            writeFileSync(inputFile, 'alpha\nneedle here\nomega\n', 'utf8');

            const output = execFileSync(process.execPath, [
                'app/main.js',
                '--invert-match',
                '-c',
                'needle',
                inputFile,
            ], {
                cwd: process.cwd(),
                encoding: 'utf8',
            });

            expect(output).toBe('2\n');
        });
    });

    test('multi-file: filename prefix', () => {
        withTempDir((tempDir) => {
            const fileA = join(tempDir, 'file_a.txt');
            const fileB = join(tempDir, 'file_b.txt');
            const fileC = join(tempDir, 'file_c.txt');

            writeFileSync(fileA, 'needle here\nhaystack\n', 'utf8');
            writeFileSync(fileB, 'no match\nneedle again\n', 'utf8');
            writeFileSync(fileC, 'nothing at all\n', 'utf8');

            const output = execFileSync(process.execPath, [
                'app/main.js',
                'needle',
                fileA,
                fileB,
            ], {
                cwd: process.cwd(),
                encoding: 'utf8',
            });

            expect(output).toBe(
                `${fileA}:needle here\n${fileB}:needle again\n`
            );
        });
    });

    test('single-file: no filename prefix', () => {
        withTempDir((tempDir) => {
            const fileA = join(tempDir, 'file_a.txt');

            writeFileSync(fileA, 'alpha\nneedle here\nomega\n', 'utf8');

            const output = execFileSync(process.execPath, [
                'app/main.js',
                'needle',
                fileA,
            ], {
                cwd: process.cwd(),
                encoding: 'utf8',
            });

            expect(output).toBe('needle here\n');
        });
    });

    test('multi-file: partial match', () => {
        withTempDir((tempDir) => {
            const fileA = join(tempDir, 'file_a.txt');
            const fileC = join(tempDir, 'file_c.txt');

            writeFileSync(fileA, 'needle here\nhaystack\n', 'utf8');
            writeFileSync(fileC, 'nothing at all\n', 'utf8');

            const output = execFileSync(process.execPath, [
                'app/main.js',
                'needle',
                fileA,
                fileC,
            ], {
                cwd: process.cwd(),
                encoding: 'utf8',
            });

            expect(output).toBe(
                `${fileA}:needle here\n`
            );
        });
    });

    test('multi-file: count per file (-c)', () => {
        withTempDir((tempDir) => {
            const fileA = join(tempDir, 'file_a.txt');
            const fileB = join(tempDir, 'file_b.txt');

            writeFileSync(fileA, 'needle here\nhaystack\nneedle again\n', 'utf8');
            writeFileSync(fileB, 'no match\nneedle\n', 'utf8');

            const output = execFileSync(process.execPath, [
                'app/main.js',
                '-c',
                'needle',
                fileA,
                fileB,
            ], {
                cwd: process.cwd(),
                encoding: 'utf8',
            });

            expect(output).toBe(
                `${fileA}:2\n${fileB}:1\n`
            );
        });
    });

    test('multi-file: missing file returns exit code 2 but still outputs valid matches', () => {
        withTempDir((tempDir) => {
            const fileA = join(tempDir, 'file_a.txt');
            const missingFile = join(tempDir, 'no_such_file.txt');

            writeFileSync(fileA, 'needle here\n', 'utf8');

            let error = null;

            try {
                execFileSync(process.execPath, [
                    'app/main.js',
                    'needle',
                    missingFile,
                    fileA,
                ], {
                    cwd: process.cwd(),
                    encoding: 'utf8',
                    stdio: ['ignore', 'pipe', 'pipe'],
                });
            } catch (e) {
                error = e;
            }

            expect(error).not.toBeNull();
            expect(error?.status).toBe(2);

            // normalize Windows line endings just in case
            const stdout = error?.stdout?.replace(/\r\n/g, '\n') ?? '';

            expect(stdout).toBe(`${fileA}:needle here\n`);
        });
    });
});

function withTempDir(callback) {
    const tempDir = mkdtempSync(join(tmpdir(), 'grep-cli-'));

    try {
        callback(tempDir);
    } finally {
        rmSync(tempDir, {recursive: true, force: true});
    }
}