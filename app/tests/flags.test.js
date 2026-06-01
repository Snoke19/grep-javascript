import * as process from 'node:process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {Flags} from '../settings/flags.js';

describe('Flags', () => {
    describe('mode selection', () => {
        test('defaults to basic regular expression mode', () => {
            const flags = new Flags({});

            expect(flags.getMode()).toBe('G');
        });

        test('uses extended regular expression mode when -E is set', () => {
            const flags = new Flags({E: true});

            expect(flags.getMode()).toBe('E');
        });

        test('uses fixed string mode when -F is set', () => {
            const flags = new Flags({F: true});

            expect(flags.getMode()).toBe('F');
        });

        test('uses Perl-compatible mode when -P is set', () => {
            const flags = new Flags({P: true});

            expect(flags.getMode()).toBe('P');
        });

        test('uses basic regular expression mode when -G is set', () => {
            const flags = new Flags({G: true});

            expect(flags.getMode()).toBe('G');
        });

        test('resolves conflicting mode flags by documented priority', () => {
            const flags = new Flags({E: true, F: true, P: true, G: true});

            expect(flags.getMode()).toBe('E');
        });
    });

    describe('patterns', () => {
        test('returns an empty pattern list when -e is absent', () => {
            const flags = new Flags({});

            expect(flags.getPatterns()).toEqual([]);
        });

        test('wraps a single -e pattern in an array', () => {
            const flags = new Flags({e: 'needle'});

            expect(flags.getPatterns()).toEqual(['needle']);
        });

        test('preserves multiple -e patterns in order', () => {
            const flags = new Flags({e: ['first', 'second']});

            expect(flags.getPatterns()).toEqual(['first', 'second']);
        });

        test('returns a defensive copy of collected patterns', () => {
            const sourcePatterns = ['first', 'second'];
            const flags = new Flags({e: sourcePatterns});

            sourcePatterns.push('third');

            expect(flags.getPatterns()).toEqual(['first', 'second']);
        });

        test('reads patterns from a -f pattern file', () => {
            const tempDir = mkdtempSync(join(tmpdir(), 'grep-flags-'));
            const patternFile = join(tempDir, 'patterns.txt');

            try {
                writeFileSync(patternFile, 'first\nsecond\n', 'utf8');

                const flags = new Flags({f: [patternFile]});

                expect(flags.getPatterns()).toEqual(['first', 'second']);
            } finally {
                rmSync(tempDir, {recursive: true, force: true});
            }
        });

        test('combines -e patterns and -f pattern file patterns in order', () => {
            const tempDir = mkdtempSync(join(tmpdir(), 'grep-flags-'));
            const patternFile = join(tempDir, 'patterns.txt');

            try {
                writeFileSync(patternFile, 'from-file\n', 'utf8');

                const flags = new Flags({e: ['from-e'], f: [patternFile]});

                expect(flags.getPatterns()).toEqual(['from-e', 'from-file']);
            } finally {
                rmSync(tempDir, {recursive: true, force: true});
            }
        });

        test('throws a grep-style error when a -f pattern file cannot be read', () => {
            expect(() => new Flags({f: ['missing-patterns.txt']}))
                .toThrow('missing-patterns.txt: No such file or directory');
        });
    });

    describe('output flags', () => {
        test('only matching output is disabled by default', () => {
            const flags = new Flags({});

            expect(flags.getOnlyMatching()).toBe(false);
        });

        test('only matching output is enabled by -o', () => {
            const flags = new Flags({o: true});

            expect(flags.getOnlyMatching()).toBe(true);
        });

        test('count output is disabled by default', () => {
            const flags = new Flags({});

            expect(flags.getCount()).toBe(false);
        });

        test('count output is enabled by -c', () => {
            const flags = new Flags({c: true});

            expect(flags.getCount()).toBe(true);
        });
    });

    describe('color', () => {
        const originalIsTTY = process.stdout.isTTY;

        afterEach(() => {
            Object.defineProperty(process.stdout, 'isTTY', {
                configurable: true,
                value: originalIsTTY,
            });
        });

        test('does not color output by default', () => {
            const flags = new Flags({});

            expect(flags.getShouldColor()).toBe(false);
        });

        test('colors output when color is always', () => {
            const flags = new Flags({color: 'always'});

            expect(flags.getShouldColor()).toBe(true);
        });

        test('colors output in auto mode when stdout is a TTY', () => {
            Object.defineProperty(process.stdout, 'isTTY', {
                configurable: true,
                value: true,
            });

            const flags = new Flags({color: 'auto'});

            expect(flags.getShouldColor()).toBe(true);
        });

        test('does not color output in auto mode when stdout is not a TTY', () => {
            Object.defineProperty(process.stdout, 'isTTY', {
                configurable: true,
                value: false,
            });

            const flags = new Flags({color: 'auto'});

            expect(flags.getShouldColor()).toBe(false);
        });

        test('does not color output when color is never', () => {
            const flags = new Flags({color: 'never'});

            expect(flags.getShouldColor()).toBe(false);
        });
    });

    describe('pattern file input', () => {
        test('returns undefined when -f is absent', () => {
            const flags = new Flags({});

            expect(flags.getPatternFiles()).toBeUndefined();
        });

        test('returns the provided pattern file list when -f is present', () => {
            const tempDir = mkdtempSync(join(tmpdir(), 'grep-flags-'));
            const patternFiles = [
                join(tempDir, 'patterns.txt'),
                join(tempDir, 'other-patterns.txt'),
            ];

            try {
                writeFileSync(patternFiles[0], 'first\n', 'utf8');
                writeFileSync(patternFiles[1], 'second\n', 'utf8');

                const flags = new Flags({f: patternFiles});

                expect(flags.getPatternFiles()).toBe(patternFiles);
            } finally {
                rmSync(tempDir, {recursive: true, force: true});
            }
        });
    });
});
