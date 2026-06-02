import {execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

describe('-w, --word-regexp', () => {
    test('selects lines where the match is bounded by line edges or non-word characters', () => {
        const output = runGrep(['-w', 'needle'], [
            'needle at start',
            'ends with needle',
            'wrapped (needle) here',
            'needle-separated',
            'separated-needle',
            'xneedle',
            'needlex',
            'needle_underscore',
            'underscore_needle',
            'needle1',
            '1needle',
        ]);

        expect(output).toBe([
            'needle at start',
            'ends with needle',
            'wrapped (needle) here',
            'needle-separated',
            'separated-needle',
            '',
        ].join('\n'));
    });

    test('treats letters, digits, and underscore as word-constituent boundary blockers', () => {
        const output = runGrep(['-w', 'cat'], [
            'cat',
            'copycat',
            'catnip',
            'cat_',
            '_cat',
            'cat1',
            '1cat',
        ]);

        expect(output).toBe('cat\n');
    });

    test('keeps fixed-string patterns literal while applying word boundaries', () => {
        const output = runGrep(['-w', '-F', 'a.b'], [
            'a.b',
            'xa.b',
            'a.bx',
            'axb',
        ]);

        expect(output).toBe('a.b\n');
    });

    test('keeps regex patterns active while applying word boundaries to the whole match', () => {
        const output = runGrep(['-w', '-E', 'a.b'], [
            'axb',
            'a.b',
            'xaxbx',
            'xa.bx',
        ]);

        expect(output).toBe('axb\na.b\n');
    });

    test('supports matches whose whole-word pattern contains no word characters', () => {
        const output = runGrep(['-w', '-F', '@@'], [
            '@@',
            'x@@',
            '@@x',
            'x@@x',
            'look @@ here',
        ]);

        expect(output).toBe('@@\nlook @@ here\n');
    });

    test('combines with -i, -o, -c, and -v using whole-word matches', () => {
        const lines = [
            'Needle and needle',
            'needlework',
            'no match',
            'NEEDLE',
        ];

        expect(runGrep(['-w', '-i', 'needle'], lines)).toBe('Needle and needle\nNEEDLE\n');
        expect(runGrep(['-w', '-i', '-o', 'needle'], lines)).toBe('Needle\nneedle\nNEEDLE\n');
        expect(runGrep(['-w', '-i', '-c', 'needle'], lines)).toBe('2\n');
        expect(runGrep(['-w', '-i', '-v', 'needle'], lines)).toBe('needlework\nno match\n');
    });

    test('matches line if at least one occurrence is a whole word, even if others are not', () => {
        const output = runGrep(['-w', 'cat'], [
            'copycat cat',
            'cat catnip',
            'copycat cat catnip',
            'copycatcatnip'
        ]);

        expect(output).toBe([
            'copycat cat',
            'cat catnip',
            'copycat cat catnip',
            ''
        ].join('\n'));
    });

    test('handles non-ASCII word characters based on standard regex word boundaries', () => {
        const output = runGrep(['-w', 'café'], [
            'café',
            'cafés',
            'decafé',
            'café!',
        ]);

        expect(output).toBe('café\ncafé!\n');
    });

    test('handles patterns containing internal whitespace or punctuation', () => {
        const output = runGrep(['-w', 'cat dog'], [
            'cat dog',
            'a cat dog b',
            'copycat dog',
            'cat doghouse',
            'cat  dog',
        ]);

        expect(output).toBe('cat dog\na cat dog b\n');
    });

    test('handles patterns with mixed word and non-word characters at the edges', () => {
        const output = runGrep(['-w', '#tag'], [
            '#tag',
            ' #tag ',
            'x#tag',
            '#tags',
        ]);

        expect(output).toBe('#tag\n #tag \n');
    });

    test('handles empty patterns gracefully', () => {
        const output = runGrep(['-w', ''], [
            'anything',
            'nothing'
        ]);

        expect(output).toBe('');
    });
});

function runGrep(args, lines) {
    return withTempFile(lines, (filePath) => {
        try {
            return execFileSync(process.execPath, [
                'app/main.js',
                ...args,
                filePath,
            ], {
                cwd: process.cwd(),
                encoding: 'utf8',
            });
        } catch (error) {
            if (error.status === 1) {
                return error.stdout || '';
            }

            throw error;
        }
    });
}

function withTempFile(lines, callback) {
    const tempDir = mkdtempSync(join(tmpdir(), 'grep-word-'));
    const filePath = join(tempDir, 'input.txt');

    try {
        writeFileSync(filePath, `${lines.join('\n')}\n`, 'utf8');
        return callback(filePath);
    } finally {
        rmSync(tempDir, {recursive: true, force: true});
    }
}
