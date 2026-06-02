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
});

function withTempDir(callback) {
    const tempDir = mkdtempSync(join(tmpdir(), 'grep-cli-'));

    try {
        callback(tempDir);
    } finally {
        rmSync(tempDir, {recursive: true, force: true});
    }
}
