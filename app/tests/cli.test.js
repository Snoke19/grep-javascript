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

describe('--word-regexp flag (-w)', () => {
    test('matches whole word inside a line', () => {
        withTempDir((tempDir) => {
            const file = join(tempDir, 'input.txt');
            writeFileSync(file, 'alpha\nneedle here\nomega\n', 'utf8');
            const out = execFileSync(process.execPath, [
                'app/main.js', '-w', 'needle', file
            ], { encoding: 'utf8' });
            expect(out).toBe('needle here\n');
        });
    });

    test('matches word at the beginning of a line', () => {
        withTempDir((tempDir) => {
            const file = join(tempDir, 'input.txt');
            writeFileSync(file, 'needle start\nmiddle\n', 'utf8');
            const out = execFileSync(process.execPath, [
                'app/main.js', '-w', 'needle', file
            ], { encoding: 'utf8' });
            expect(out).toBe('needle start\n');
        });
    });

    test('matches word at the end of a line', () => {
        withTempDir((tempDir) => {
            const file = join(tempDir, 'input.txt');
            writeFileSync(file, 'ends with needle\n', 'utf8');
            const out = execFileSync(process.execPath, [
                'app/main.js', '-w', 'needle', file
            ], { encoding: 'utf8' });
            expect(out).toBe('ends with needle\n');
        });
    });

    test('matches word surrounded by punctuation', () => {
        withTempDir((tempDir) => {
            const file = join(tempDir, 'input.txt');
            writeFileSync(file, 'look: (needle) here!\n', 'utf8');
            const out = execFileSync(process.execPath, [
                'app/main.js', '-w', 'needle', file
            ], { encoding: 'utf8' });
            expect(out).toBe('look: (needle) here!\n');
        });
    });

    test('does NOT match when pattern is embedded inside another word', () => {
        withTempDir((tempDir) => {
            const file = join(tempDir, 'input.txt');
            writeFileSync(file, 'haystackneedlehere\nneedle alone\n', 'utf8');
            const out = execFileSync(process.execPath, [
                'app/main.js', '-w', 'needle', file
            ], { encoding: 'utf8' });
            // only the line where needle is a whole word should appear
            expect(out).toBe('needle alone\n');
        });
    });

    test('does NOT match when pattern is adjacent to underscore (word char)', () => {
        withTempDir((tempDir) => {
            const file = join(tempDir, 'input.txt');
            writeFileSync(file, 'foo_needle_bar\nneedle\n', 'utf8');
            const out = execFileSync(process.execPath, [
                'app/main.js', '-w', 'needle', file
            ], { encoding: 'utf8' });
            // foo_needle_bar NOT matched, but the line with "needle" alone is
            expect(out).toBe('needle\n');
        });
    });

    test('matches multiple occurrences on the same line (prints line once)', () => {
        withTempDir((tempDir) => {
            const file = join(tempDir, 'input.txt');
            writeFileSync(file, 'needle and needle again\n', 'utf8');
            const out = execFileSync(process.execPath, [
                'app/main.js', '-w', 'needle', file
            ], { encoding: 'utf8' });
            expect(out).toBe('needle and needle again\n');
        });
    });

    test('literal mode -F: pattern with regex chars is taken literally, whole word match', () => {
        withTempDir((tempDir) => {
            const file = join(tempDir, 'input.txt');
            writeFileSync(file, 'a.b works\naxb fails\n', 'utf8');
            const out = execFileSync(process.execPath, [
                'app/main.js', '-w', '-F', 'a.b', file
            ], { encoding: 'utf8' });
            // only the line containing literal a.b as a whole word
            expect(out).toBe('a.b works\n');
        });
    });

    test('regex mode -E with -w: adds word boundaries only, pattern still regex', () => {
        withTempDir((tempDir) => {
            const file = join(tempDir, 'input.txt');
            writeFileSync(file, 'axb was here\na.b literal\nxaxbx\n', 'utf8');
            const out = execFileSync(process.execPath, [
                'app/main.js', '-w', '-E', 'a.b', file
            ], { encoding: 'utf8' });
            // Both "axb" and "a.b" are whole-word matches for the regex a.b
            expect(out).toBe('axb was here\na.b literal\n');
        });
    });

    test('-w with -E: matches only whole word even if pattern contains word chars only', () => {
        withTempDir((tempDir) => {
            const file = join(tempDir, 'input.txt');
            writeFileSync(file, 'cat is here\nconcat fails\ncatalyst fails\n', 'utf8');
            const out = execFileSync(process.execPath, [
                'app/main.js', '-w', '-E', 'cat', file
            ], { encoding: 'utf8' });
            // only "cat" as a whole word
            expect(out).toBe('cat is here\n');
        });
    });

    test('-w with -F: literal dot is part of the word', () => {
        withTempDir((tempDir) => {
            const file = join(tempDir, 'input.txt');
            writeFileSync(file, 'a.b works\naxb fails\n', 'utf8');
            const out = execFileSync(process.execPath, [
                'app/main.js', '-w', '-F', 'a.b', file
            ], { encoding: 'utf8' });
            // only the line containing the literal a.b as a whole word
            expect(out).toBe('a.b works\n');
        });
    });

    test('combined with -i (ignore case)', () => {
        withTempDir((tempDir) => {
            const file = join(tempDir, 'input.txt');
            writeFileSync(file, 'Needle\nNEEDLE\nnEeDlE\n', 'utf8');
            const out = execFileSync(process.execPath, [
                'app/main.js', '-w', '-i', 'needle', file
            ], { encoding: 'utf8' });
            // all three lines should match because of case-insensitive whole word
            expect(out).toBe('Needle\nNEEDLE\nnEeDlE\n');
        });
    });

    test('combined with -c (count)', () => {
        withTempDir((tempDir) => {
            const file = join(tempDir, 'input.txt');
            writeFileSync(file, 'needle here\nno match\nneedle again\n', 'utf8');
            const out = execFileSync(process.execPath, [
                'app/main.js', '-w', '-c', 'needle', file
            ], { encoding: 'utf8' });

            const cleanedOutput = out.trim();
            const count = parseInt(cleanedOutput, 10);

            expect(count).toBe(2);
            expect(cleanedOutput).toMatch(/^\d+$/);
        });
    });

    test('combined with -o (only matching)', () => {
        withTempDir((tempDir) => {
            const file = join(tempDir, 'input.txt');
            writeFileSync(file, 'needle and another needle\n', 'utf8');
            const out = execFileSync(process.execPath, [
                'app/main.js', '-w', '-o', 'needle', file
            ], { encoding: 'utf8' });
            // should print "needle" twice (once per match)
            expect(out).toBe('needle\nneedle\n');
        });
    });

    test('handles empty lines and no-match scenario', () => {
        withTempDir((tempDir) => {
            const file = join(tempDir, 'input.txt');
            writeFileSync(file, 'no match here\nnothing\n', 'utf8');
            const out = execFileSync(process.execPath, [
                'app/main.js', '-w', 'needle', file
            ], { encoding: 'utf8' });
            // no output expected
            expect(out).toBe('');
        });
    });

    test('with multiple files, prefixes filenames', () => {
        withTempDir((tempDir) => {
            const file1 = join(tempDir, 'a.txt');
            const file2 = join(tempDir, 'b.txt');
            writeFileSync(file1, 'needle yes\n', 'utf8');
            writeFileSync(file2, 'needle no\nno match\n', 'utf8');
            const out = execFileSync(process.execPath, [
                'app/main.js', '-w', 'needle', file1, file2
            ], { encoding: 'utf8' });
            // depending on your implementation, multiple files may be labelled
            // typical grep prints "filename:line"
            expect(out).toContain('a.txt:needle yes');
            expect(out).toContain('b.txt:needle no');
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
