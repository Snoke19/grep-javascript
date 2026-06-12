import {execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

/**
 * Executes the grep CLI command and returns standard output.
 * @param {string[]} args CLI arguments
 * @param {Object} options Execution options
 */
function runGrepCommand(args, options = {}) {
    try {
        const stdout = execFileSync(process.execPath, [
            join(process.cwd(), 'app/main.js'),
            ...args,
        ], {
            cwd: options.cwd || process.cwd(),
            encoding: 'utf8',
        });
        return stdout.replace(/\r\n/g, '\n');
    } catch (error) {
        if (error.status === 1 || error.status === 2) {
            return error.stdout?.replace(/\r\n/g, '\n') || '';
        }
        throw error;
    }
}

/**
 * Executes the grep CLI command and returns raw execution data.
 */
function runGrepRawCommand(args, options = {}) {
    try {
        execFileSync(process.execPath, [
            join(process.cwd(), 'app/main.js'),
            ...args,
        ], {
            cwd: options.cwd || process.cwd(),
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'pipe']
        });
        return {status: 0, stderr: '', stdout: ''};
    } catch (error) {
        return {
            status: error.status,
            stderr: error.stderr?.replace(/\r\n/g, '\n') || '',
            stdout: error.stdout?.replace(/\r\n/g, '\n') || ''
        };
    }
}

function withTempDir(callback) {
    const tempDir = mkdtempSync(join(tmpdir(), 'grep-cli-'));
    try {
        callback(tempDir);
    } finally {
        rmSync(tempDir, {recursive: true, force: true});
    }
}

/**
 * The unified multi-file Happy Path helper.
 * Creates multiple temporary files, runs grep from within that directory, and returns stdout.
 */
function runMultiFileGrep(args, filesRecord) {
    let result;
    withTempDir((tempDir) => {
        for (const [name, lines] of Object.entries(filesRecord)) {
            writeFileSync(join(tempDir, name), lines.join('\n') + '\n', 'utf8');
        }
        result = runGrepCommand(args, {cwd: tempDir});
    });
    return result;
}

/**
 * The unified multi-file Error & Validation helper.
 */
function runMultiFileGrepRaw(args, filesRecord) {
    let result;
    withTempDir((tempDir) => {
        for (const [name, lines] of Object.entries(filesRecord)) {
            writeFileSync(join(tempDir, name), lines.join('\n') + '\n', 'utf8');
        }
        result = runGrepRawCommand(args, {cwd: tempDir});
    });
    return result;
}

/**
 * The "Happy Path" test helper for single-file scenarios.
 */
function runGrep(args, lines) {
    return runMultiFileGrep([...args, 'input.txt'], {
        'input.txt': lines
    });
}

/**
 * The "Error & Validation" test helper for single-file scenarios.
 */
function runGrepRaw(args, lines) {
    return runMultiFileGrepRaw([...args, 'input.txt'], {
        'input.txt': lines
    });
}

// ---------------------------------------------------------------------------
// Mode E – Extended Regular Expressions
// ---------------------------------------------------------------------------
describe('Mode E - extended regular expressions', () => {
    test('supports character classes and negated character classes', () => {
        expect(runGrep(['-E', String.raw`[abc]`], ['apple', 'dog'])).toBe('apple\n');
        expect(runGrep(['-E', String.raw`[^abc]`], ['cat', 'cab'])).toBe('cat\n');
    });

    test('supports sequences of digit and word escapes', () => {
        expect(runGrep(['-E', String.raw`\d apple`], ['1 apple', '1 orange'])).toBe('1 apple\n');
        expect(runGrep(['-E', String.raw`\d\d\d apples`], ['I got 100 apples'])).toBe('I got 100 apples\n');
        expect(runGrep(['-E', String.raw`\d \w\w\ws`], ['4 cats'])).toBe('4 cats\n');
    });

    test('supports quantifiers', () => {
        expect(runGrep(['-E', String.raw`a+`], ['apple', 'dog'])).toBe('apple\n');
        expect(runGrep(['-E', String.raw`dogs?`], ['dog', 'dogs'])).toBe('dog\ndogs\n');
        expect(runGrep(['-E', String.raw`colou?r`], ['color', 'colour'])).toBe('color\ncolour\n');
    });

    test('supports wildcard and anchors', () => {
        expect(runGrep(['-E', String.raw`d.g`], ['dog', 'dg'])).toBe('dog\n');
        expect(runGrep(['-E', String.raw`^log`], ['logs', 'slog'])).toBe('logs\n');
        expect(runGrep(['-E', String.raw`dog$`], ['hotdog', 'dogs'])).toBe('hotdog\n');
    });

    test('supports grouping and alternation', () => {
        expect(runGrep(['-E', String.raw`(cat|dog)`], ['cat', 'doghouse', 'apple'])).toBe('cat\ndoghouse\n');
        expect(runGrep(['-E', String.raw`I like (cats|dogs)`], ['I like cats'])).toBe('I like cats\n');
    });

    test('supports * (zero-or-more) quantifier', () => {
        expect(runGrep(['-E', 'ab*c'], ['ac', 'abc', 'abbbc', 'aXc'])).toBe('ac\nabc\nabbbc\n');
    });

    test('supports {n}, {n,}, and {n,m} interval quantifiers', () => {
        expect(runGrep(['-E', 'a{3}'], ['aa', 'aaa', 'aaaa'])).toBe('aaa\naaaa\n');
        expect(runGrep(['-E', 'a{2,4}'], ['a', 'aa', 'aaaaa'])).toBe('aa\naaaaa\n');
        expect(runGrep(['-E', 'a{2,}'], ['a', 'aa', 'aaa'])).toBe('aa\naaa\n');
    });

    test('supports \\s and \\S whitespace class escapes', () => {
        expect(runGrep(['-E', String.raw`hello\sworld`], ['hello world', 'hello\tworld', 'helloworld']))
            .toBe('hello world\nhello\tworld\n');
        expect(runGrep(['-E', String.raw`^\S+$`], ['hello', 'hello world'])).toBe('hello\n');
    });

    test('supports \\b word boundary', () => {
        expect(runGrep(['-E', String.raw`\bcat\b`], ['cat', 'cats', 'scat', 'a cat here']))
            .toBe('cat\na cat here\n');
    });

    test('supports nested capturing groups', () => {
        expect(runGrep(['-E', String.raw`(gr(a|e)y)`], ['gray', 'grey', 'griy'])).toBe('gray\ngrey\n');
    });

    test('combines multiple features in a real-world structural pattern', () => {
        // IPv4-style structure: 1–3 digits, repeated 4 times with dots
        expect(runGrep(['-E', String.raw`^\d{1,3}(\.\d{1,3}){3}$`], [
            '192.168.1.1',
            '10.0.0.1',
            'not.an.ip',
            '1.2.3.4.5',
        ])).toBe('192.168.1.1\n10.0.0.1\n');
    });

    test('returns exit code 1 when no lines match', () => {
        expect(runGrepRaw(['-E', 'xyz{5}'], ['abc', 'def']).status).toBe(1);
    });
});

// ---------------------------------------------------------------------------
// Mode F – Fixed Strings
// ---------------------------------------------------------------------------
describe('Mode F - fixed strings', () => {
    test('matches regex metacharacters literally', () => {
        expect(runGrep(['-F', 'hello.world'], ['hello.world', 'hello_world'])).toBe('hello.world\n');
        expect(runGrep(['-F', '(test)'], ['(test)'])).toBe('(test)\n');
        expect(runGrep(['-F', 'a+*'], ['a+*'])).toBe('a+*\n');
    });

    test('matches a literal backslash sequence', () => {
        expect(runGrep(['-F', String.raw`\d`], [String.raw`\d`, '5'])).toBe(String.raw`\d` + '\n');
    });

    test('matches ^ and $ as literal characters, not anchors', () => {
        expect(runGrep(['-F', '^hello'], ['^hello', 'hello'])).toBe('^hello\n');
        expect(runGrep(['-F', 'end$'], ['end$', 'end'])).toBe('end$\n');
    });

    test('matches bracket expressions as literals, not character classes', () => {
        expect(runGrep(['-F', '[a-z]+'], ['[a-z]+', 'hello'])).toBe('[a-z]+\n');
    });

    test('matches pipe as a literal without alternation semantics', () => {
        expect(runGrep(['-F', 'cat|dog'], ['cat|dog', 'cat', 'dog'])).toBe('cat|dog\n');
    });

    test('matches ? as a literal without quantifier semantics', () => {
        expect(runGrep(['-F', 'colour?'], ['colour?', 'colour', 'color'])).toBe('colour?\n');
    });

    test('returns exit code 1 when the literal string is absent from all lines', () => {
        expect(runGrepRaw(['-F', 'a+b'], ['ab', 'aab', 'a b']).status).toBe(1);
    });

});

// ---------------------------------------------------------------------------
// Mode G – Basic Regular Expressions
// ---------------------------------------------------------------------------
describe('Mode G - basic regular expressions', () => {
    test('treats unescaped extended operators as literals', () => {
        expect(runGrep(['-G', 'a+'], ['a+', 'aaa'])).toBe('a+\n');
        expect(runGrep(['-G', 'a|b'], ['a|b'])).toBe('a|b\n');
        expect(runGrep(['-G', '(test)'], ['(test)'])).toBe('(test)\n');
    });

    test('uses escaped BRE operators as regex operators', () => {
        expect(runGrep(['-G', String.raw`a\+`], ['aaa'])).toBe('aaa\n');
        expect(runGrep(['-G', String.raw`a\|b`], ['a', 'b'])).toBe('a\nb\n');
    });

    test('preserves JavaScript character escapes', () => {
        expect(runGrep(['-G', String.raw`\d`], ['5', 'a'])).toBe('5\n');
        expect(runGrep(['-G', String.raw`\w`], ['hello'])).toBe('hello\n');
    });

    test('handles a trailing backslash as a literal backslash', () => {
        expect(runGrep(['-G', 'abc\\'], ['abc\\'])).toBe('abc\\\n');
    });

    test('supports \\{n\\}, \\{n,\\}, and \\{n,m\\} BRE interval quantifiers', () => {
        expect(runGrep(['-G', String.raw`a\{3\}`], ['aa', 'aaa', 'aaaa'])).toBe('aaa\naaaa\n');
        expect(runGrep(['-G', String.raw`a\{2,4\}`], ['a', 'aa', 'aaaaa'])).toBe('aa\naaaaa\n');
        expect(runGrep(['-G', String.raw`a\{2,\}`], ['a', 'aa', 'aaa'])).toBe('aa\naaa\n');
    });

    test('supports \\( \\) BRE grouping combined with \\| alternation and \\? optional', () => {
        expect(runGrep(['-G', String.raw`\(cat\|dog\)s\?`], ['cats', 'dogs', 'cat', 'dog', 'bird']))
            .toBe('cats\ndogs\ncat\ndog\n');
    });

    test('supports \\1 backreferences for repeated substrings', () => {
        expect(runGrep(['-G', String.raw`\(.\)\1`], ['aa', 'ab', 'bb', 'cc'])).toBe('aa\nbb\ncc\n');
    });

    test('supports ^ and $ anchors in BRE mode', () => {
        expect(runGrep(['-G', String.raw`^[0-9]`], ['1st', 'first', '2nd'])).toBe('1st\n2nd\n');
        expect(runGrep(['-G', String.raw`[0-9]$`], ['row1', 'row', '2'])).toBe('row1\n2\n');
    });

    test('returns exit code 1 when no lines match in BRE mode', () => {
        // abccccc (5 c's) is absent from both lines
        expect(runGrepRaw(['-G', String.raw`abc\{5\}`], ['abc', 'abcabc']).status).toBe(1);
    });
});

// ---------------------------------------------------------------------------
// Mode P – Perl-Compatible Regular Expressions
// ---------------------------------------------------------------------------
describe('Mode P - Perl-compatible regular expressions', () => {
    test('supports JavaScript regex features used as PCRE-like behavior', () => {
        expect(runGrep(['-P', String.raw`\d(?=3)`], ['123', '124'])).toBe('123\n');
        expect(runGrep(['-P', String.raw`(?:ab)+`], ['abab'])).toBe('abab\n');
    });

    test('supports negative lookahead', () => {
        // \d(?!px) — a digit NOT immediately followed by "px"
        // '2px': only digit is 2, followed by px → no match
        // '3em': digit 3 followed by em → match
        // '42':  digit 4 followed by 2  → match
        expect(runGrep(['-P', String.raw`\d(?!px)`], ['2px', '3em', '42'])).toBe('3em\n42\n');
    });

    test('supports positive lookbehind', () => {
        // (?<=@)\w+ — word chars that follow an @ sign
        expect(runGrep(['-P', String.raw`(?<=@)\w+`], ['user@example', 'noatsign'])).toBe('user@example\n');
    });

    test('supports negative lookbehind', () => {
        // (?<!#)\bcat\b — the whole word "cat" NOT immediately preceded by #
        expect(runGrep(['-P', String.raw`(?<!#)\bcat\b`], ['#cat', 'a cat', 'cats'])).toBe('a cat\n');
    });

    test('supports \\b word boundary', () => {
        expect(runGrep(['-P', String.raw`\bfoo\b`], ['foo', 'foobar', 'barfoo', 'bar foo end']))
            .toBe('foo\nbar foo end\n');
    });

    test('supports \\s and \\S whitespace escapes', () => {
        expect(runGrep(['-P', String.raw`^\S+$`], ['hello', 'hello world'])).toBe('hello\n');
        expect(runGrep(['-P', String.raw`\s{2,}`], ['a  b', 'a b', 'a   c'])).toBe('a  b\na   c\n');
    });

    test('supports non-greedy quantifiers', () => {
        // <.+?> matches the shortest possible <…> span
        expect(runGrep(['-P', String.raw`<.+?>`], ['<b>bold</b>', '<br>', 'no tags']))
            .toBe('<b>bold</b>\n<br>\n');
    });

    test('supports named capture groups', () => {
        expect(runGrep(['-P', String.raw`(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})`], [
            '2024-01-15',
            '1999-12-31',
            'not-a-date',
        ])).toBe('2024-01-15\n1999-12-31\n');
    });

});

describe('CLI synopsis forms', () => {
    test('supports grep PATTERN FILE with one pattern, one file, and no flags', () => {
        const output = runMultiFileGrep(['needle', 'input.txt'], {
            'input.txt': ['alpha', 'needle here', 'omega']
        });
        expect(output).toBe('needle here\n');
    });

    test('treats extra operands after PATTERN as files', () => {
        const output = runMultiFileGrep(['needle', 'first.txt', 'second.txt'], {
            'first.txt': ['needle in first'],
            'second.txt': ['needle in second']
        });
        expect(output).toBe('first.txt:needle in first\nsecond.txt:needle in second\n');
    });

    test('supports -v to print non-matching lines', () => {
        const output = runMultiFileGrep(['-v', 'needle', 'input.txt'], {
            'input.txt': ['alpha', 'needle here', 'omega']
        });
        expect(output).toBe('alpha\nomega\n');
    });

    test('supports --invert-match with -c to count non-matching lines', () => {
        const output = runMultiFileGrep(['--invert-match', '-c', 'needle', 'input.txt'], {
            'input.txt': ['alpha', 'needle here', 'omega']
        });
        expect(output).toBe('2\n');
    });

    test('multi-file: filename prefix', () => {
        const output = runMultiFileGrep(['needle', 'file_a.txt', 'file_b.txt'], {
            'file_a.txt': ['needle here', 'haystack'],
            'file_b.txt': ['no match', 'needle again'],
            'file_c.txt': ['nothing at all']
        });
        expect(output).toBe('file_a.txt:needle here\nfile_b.txt:needle again\n');
    });

    test('single-file: no filename prefix', () => {
        const output = runMultiFileGrep(['needle', 'file_a.txt'], {
            'file_a.txt': ['alpha', 'needle here', 'omega']
        });
        expect(output).toBe('needle here\n');
    });

    test('multi-file: partial match', () => {
        const output = runMultiFileGrep(['needle', 'file_a.txt', 'file_c.txt'], {
            'file_a.txt': ['needle here', 'haystack'],
            'file_c.txt': ['nothing at all']
        });
        expect(output).toBe('file_a.txt:needle here\n');
    });

    test('multi-file: count per file (-c)', () => {
        const output = runMultiFileGrep(['-c', 'needle', 'file_a.txt', 'file_b.txt'], {
            'file_a.txt': ['needle here', 'haystack', 'needle again'],
            'file_b.txt': ['no match', 'needle']
        });
        expect(output).toBe('file_a.txt:2\nfile_b.txt:1\n');
    });

    test('multi-file: missing file returns exit code 2 but still outputs valid matches', () => {
        const result = runMultiFileGrepRaw(['needle', 'no_such_file.txt', 'file_a.txt'], {
            'file_a.txt': ['needle here']
        });

        expect(result.status).toBe(2);
        expect(result.stdout).toBe('file_a.txt:needle here\n');
    });
});

describe('Pattern parsing basic', () => {
    test('accepts a single pattern string', () => {
        expect(runGrep(['-F', 'abc'], ['abc'])).toBe('abc\n');
    });

    test('accepts multiple patterns via multiple -e flags', () => {
        expect(runGrep(['-F', '-e', 'abc', '-e', 'def'], ['abc', 'def', 'xyz'])).toBe('abc\ndef\n');
    });

    test('defaults to basic regular expressions (-G) for unspecified mode', () => {
        expect(runGrep(['a+'], ['aaa'])).toBe('');
        expect(runGrep(['a\\+'], ['aaa'])).toBe('aaa\n');
    });
});

describe('Match behaviors', () => {
    test('match returns true when a pattern appears anywhere', () => {
        expect(runGrep(['-F', 'cat'], ['dog', 'the cat sat'])).toBe('the cat sat\n');
    });

    test('ignoreCase matches input that differs only by case', () => {
        expect(runGrep(['-G', '-i', 'Aged'], ['aged top'])).toBe('aged top\n');
        expect(runGrep(['-G', 'Aged'], ['aged top'])).toBe('');
    });
});

describe('Highlighting', () => {
    test('wraps matched text with ANSI color codes when color is enabled', () => {
        const out = runGrep(['-F', '--color=always', 'cat'], ['the cat sat']);
        expect(out).toBe('the \x1b[01;31mcat\x1b[m sat\n');
    });

    test('returns the original line when color is disabled', () => {
        const out = runGrep(['-F', '--color=never', 'cat'], ['the cat sat']);
        expect(out).toBe('the cat sat\n');
    });
});

describe('Pattern validation', () => {
    test('rejects invalid regex syntax and exits with 2', () => {
        const result = runGrepRaw(['-E', '('], ['test']);
        expect(result.status).toBe(2);
        expect(result.stderr).toContain('Invalid regular expression');
    });

    test('rejects patterns over the configured limit', () => {
        const oversizedPattern = 'a'.repeat(10000 + 1); // Max pattern length + 1
        const result = runGrepRaw(['-F', oversizedPattern], ['test']);
        expect(result.status).toBe(2);
        expect(result.stderr).toContain('pattern is too long');
    });
});

describe('Word and Line Regexp boundaries', () => {
    test('wordRegexp enforces word boundaries', () => {
        const lines = ['needle here', 'haystackneedlehere', 'foo_needle_bar', 'a.b works', 'axb'];
        expect(runGrep(['-F', '-w', 'needle'], lines)).toBe('needle here\n');
        expect(runGrep(['-F', '-w', 'a.b'], lines)).toBe('a.b works\n');
    });

    test('lineRegexp enforces whole line boundaries', () => {
        expect(runGrep(['-F', '-x', 'needle'], ['needle', 'needle here'])).toBe('needle\n');
        expect(runGrep(['-F', '-x', 'a.b'], ['a.b', 'axb'])).toBe('a.b\n');

        expect(runGrep(['-E', '-x', 'c.t'], ['cat', 'catapult'])).toBe('cat\n');
    });

    test('wordRegexp and lineRegexp combined enforce both exact line and word', () => {
        expect(runGrep(['-F', '-w', '-x', 'needle'], ['needle', ' needle ', 'foo needle bar'])).toBe('needle\n');
    });
});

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
        const output = runGrep(['-w', '-F', 'a.b'], ['a.b', 'xa.b', 'a.bx', 'axb']);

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