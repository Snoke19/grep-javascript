import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {Flags} from '../settings/flags.js';

describe('Flags', () => {
    describe('mode', () => {
        test('returns the mode passed by the CLI layer', () => {
            const flags = new Flags({mode: 'F'});

            expect(flags.getMode()).toBe('F');
        });

        test('does not infer a default mode itself', () => {
            const flags = new Flags({});

            expect(flags.getMode()).toBeUndefined();
        });
    });

    describe('patterns', () => {
        test('returns an empty pattern list when no inline or file patterns are provided', () => {
            const flags = new Flags({});

            expect(flags.getPatterns()).toEqual([]);
        });

        test('preserves inline patterns in order', () => {
            const flags = new Flags({patterns: ['first', 'second']});

            expect(flags.getPatterns()).toEqual(['first', 'second']);
        });

        test('reads patterns from a pattern file', () => {
            withTempDir((tempDir) => {
                const patternFile = join(tempDir, 'patterns.txt');
                writeFileSync(patternFile, 'first\nsecond\n', 'utf8');

                const flags = new Flags({patternFiles: [patternFile]});

                expect(flags.getPatterns()).toEqual(['first', 'second']);
            });
        });

        test('trims pattern file lines and ignores empty lines', () => {
            withTempDir((tempDir) => {
                const patternFile = join(tempDir, 'patterns.txt');
                writeFileSync(patternFile, '  first  \n\nsecond\n   \n', 'utf8');

                const flags = new Flags({patternFiles: [patternFile]});

                expect(flags.getPatterns()).toEqual(['first', 'second']);
            });
        });

        test('combines inline patterns before pattern-file patterns', () => {
            withTempDir((tempDir) => {
                const patternFile = join(tempDir, 'patterns.txt');
                writeFileSync(patternFile, 'from-file\n', 'utf8');

                const flags = new Flags({
                    patterns: ['from-inline'],
                    patternFiles: [patternFile],
                });

                expect(flags.getPatterns()).toEqual(['from-inline', 'from-file']);
            });
        });

        test('reads multiple pattern files in order', () => {
            withTempDir((tempDir) => {
                const firstPatternFile = join(tempDir, 'first-patterns.txt');
                const secondPatternFile = join(tempDir, 'second-patterns.txt');
                writeFileSync(firstPatternFile, 'first\n', 'utf8');
                writeFileSync(secondPatternFile, 'second\n', 'utf8');

                const flags = new Flags({
                    patternFiles: [firstPatternFile, secondPatternFile],
                });

                expect(flags.getPatterns()).toEqual(['first', 'second']);
            });
        });

        test('throws a grep-style error when a pattern file cannot be read', () => {
            expect(() => new Flags({patternFiles: ['missing-patterns.txt']}))
                .toThrow('missing-patterns.txt: No such file or directory');
        });
    });

    describe('Show only matched lines', () => {
        test('only matching output is disabled by default', () => {
            const flags = new Flags({});

            expect(flags.getOnlyMatching()).toBe(false);
        });

        test('only matching output uses the provided option value', () => {
            const flags = new Flags({onlyMatching: true});

            expect(flags.getOnlyMatching()).toBe(true);
        });
    });

    describe('Show count matched lines', () => {

        test('count output is disabled by default', () => {
            const flags = new Flags({});

            expect(flags.getCount()).toBe(false);
        });

        test('count output uses the provided option value', () => {
            const flags = new Flags({count: true});

            expect(flags.getCount()).toBe(true);
        });
    });

    describe('Show colored matched lines', () => {
        test('color output is disabled by default', () => {
            const flags = new Flags({});

            expect(flags.getShouldColor()).toBe(false);
        });

        test('color output uses the provided option value', () => {
            const flags = new Flags({shouldColor: true});

            expect(flags.getShouldColor()).toBe(true);
        });
    });

    describe('files', () => {
        test('returns an empty file list by default', () => {
            const flags = new Flags({});

            expect(flags.getFiles()).toEqual([]);
        });

        test('returns the provided search files', () => {
            const files = ['first.txt', 'second.txt'];
            const flags = new Flags({files});

            expect(flags.getFiles()).toBe(files);
        });

        test('returns the provided pattern files', () => {
            withTempDir((tempDir) => {
                const patternFile = join(tempDir, 'patterns.txt');
                writeFileSync(patternFile, 'needle\n', 'utf8');

                const patternFiles = [patternFile];
                const flags = new Flags({patternFiles});

                expect(flags.getPatternFiles()).toBe(patternFiles);
            });
        });
    });
});

function withTempDir(callback) {
    const tempDir = mkdtempSync(join(tmpdir(), 'grep-flags-'));

    try {
        callback(tempDir);
    } finally {
        rmSync(tempDir, {recursive: true, force: true});
    }
}
