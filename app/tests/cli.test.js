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

// ---------------------------------------------------------------------------
// CLI synopsis forms
// ---------------------------------------------------------------------------
describe('CLI synopsis forms', () => {

    test('single-file match — exits code 0', () => {
        expect(runMultiFileGrepRaw(['needle', 'input.txt'], {
            'input.txt': ['needle here']
        }).status).toBe(0);
    });

    test('single-file no match — exits code 1', () => {
        expect(runMultiFileGrepRaw(['needle', 'input.txt'], {
            'input.txt': ['alpha', 'beta']
        }).status).toBe(1);
    });

    // --- PATTERN FILE form -------------------------------------------------

    test('PATTERN FILE — single file, no flags, returns only matching lines', () => {
        expect(runMultiFileGrep(['needle', 'input.txt'], {
            'input.txt': ['alpha', 'needle here', 'omega']
        })).toBe('needle here\n');
    });

    test('PATTERN FILE FILE … — multiple positional file arguments all get processed', () => {
        expect(runMultiFileGrep(['needle', 'first.txt', 'second.txt'], {
            'first.txt': ['needle in first'],
            'second.txt': ['needle in second']
        })).toBe('first.txt:needle in first\nsecond.txt:needle in second\n');
    });

    // --- filename prefix rules ---------------------------------------------

    test('single-file — match lines have no filename prefix', () => {
        expect(runMultiFileGrep(['needle', 'file_a.txt'], {
            'file_a.txt': ['alpha', 'needle here', 'omega']
        })).toBe('needle here\n');
    });

    test('multi-file — each match line is prefixed with the source filename', () => {
        expect(runMultiFileGrep(['needle', 'file_a.txt', 'file_b.txt'], {
            'file_a.txt': ['needle here', 'haystack'],
            'file_b.txt': ['no match', 'needle again'],
            'file_c.txt': ['nothing at all']
        })).toBe('file_a.txt:needle here\nfile_b.txt:needle again\n');
    });

    test('multi-file — files with zero matches are omitted from output', () => {
        expect(runMultiFileGrep(['needle', 'file_a.txt', 'file_c.txt'], {
            'file_a.txt': ['needle here', 'haystack'],
            'file_c.txt': ['nothing at all']
        })).toBe('file_a.txt:needle here\n');
    });

    test.skip('-H / --with-filename — forces filename prefix even for a single file', () => {
        expect(runMultiFileGrep(['-H', 'needle', 'input.txt'], {
            'input.txt': ['alpha', 'needle here', 'omega']
        })).toBe('input.txt:needle here\n');
    });

    test.skip('-h / --no-filename — suppresses filename prefix in multi-file output', () => {
        expect(runMultiFileGrep(['-h', 'needle', 'file_a.txt', 'file_b.txt'], {
            'file_a.txt': ['needle in a'],
            'file_b.txt': ['needle in b']
        })).toBe('needle in a\nneedle in b\n');
    });

    // --- invert match ------------------------------------------------------

    test('-v / --invert-match — single file, prints only non-matching lines', () => {
        expect(runMultiFileGrep(['-v', 'needle', 'input.txt'], {
            'input.txt': ['alpha', 'needle here', 'omega']
        })).toBe('alpha\nomega\n');
    });

    test('-v multi-file — inverts across all files with filename prefix', () => {
        expect(runMultiFileGrep(['-v', 'needle', 'file_a.txt', 'file_b.txt'], {
            'file_a.txt': ['needle', 'haystack'],
            'file_b.txt': ['straw', 'needle too']
        })).toBe('file_a.txt:haystack\nfile_b.txt:straw\n');
    });

    // --- count mode --------------------------------------------------------

    test('-c single-file — reports match count without filename prefix', () => {
        expect(runMultiFileGrep(['-c', 'needle', 'input.txt'], {
            'input.txt': ['needle', 'haystack', 'needle again']
        })).toBe('2\n');
    });

    test('-c multi-file — reports per-file count with filename prefix', () => {
        expect(runMultiFileGrep(['-c', 'needle', 'file_a.txt', 'file_b.txt'], {
            'file_a.txt': ['needle here', 'haystack', 'needle again'],
            'file_b.txt': ['no match', 'needle']
        })).toBe('file_a.txt:2\nfile_b.txt:1\n');
    });

    test('--invert-match -c — counts non-matching lines', () => {
        expect(runMultiFileGrep(['--invert-match', '-c', 'needle', 'input.txt'], {
            'input.txt': ['alpha', 'needle here', 'omega']
        })).toBe('2\n');
    });

    // --- line numbers ------------------------------------------------------

    test.skip('-n / --line-number — prefixes each match with its 1-based line number', () => {
        expect(runMultiFileGrep(['-n', 'needle', 'input.txt'], {
            'input.txt': ['alpha', 'needle here', 'omega', 'needle again']
        })).toBe('2:needle here\n4:needle again\n');
    });

    test.skip('-n multi-file — includes both filename and line number', () => {
        expect(runMultiFileGrep(['-n', 'needle', 'file_a.txt', 'file_b.txt'], {
            'file_a.txt': ['alpha', 'needle here'],
            'file_b.txt': ['needle first', 'omega']
        })).toBe('file_a.txt:2:needle here\nfile_b.txt:1:needle first\n');
    });

    // --- case-insensitive --------------------------------------------------

    test('-i / --ignore-case — matches regardless of letter case', () => {
        expect(runMultiFileGrep(['-i', 'needle', 'input.txt'], {
            'input.txt': ['NEEDLE', 'Needle', 'haystack']
        })).toBe('NEEDLE\nNeedle\n');
    });

    // --- file-list flags ---------------------------------------------------

    test('-l / --files-with-matches — prints only filenames containing at least one match', () => {
        expect(runMultiFileGrep(['-l', 'needle', 'file_a.txt', 'file_b.txt', 'file_c.txt'], {
            'file_a.txt': ['needle here'],
            'file_b.txt': ['no match'],
            'file_c.txt': ['another needle']
        })).toBe('file_a.txt\nfile_c.txt\n');
    });

    test('-L / --files-without-match — prints only filenames with no match', () => {
        expect(runMultiFileGrep(['-L', 'needle', 'file_a.txt', 'file_b.txt', 'file_c.txt'], {
            'file_a.txt': ['needle here'],
            'file_b.txt': ['no match'],
            'file_c.txt': ['another needle']
        })).toBe('file_b.txt\n');
    });

    // --- only-matching -----------------------------------------------------

    test('-o / --only-matching — prints only the matched substring, not the whole line', () => {
        expect(runMultiFileGrep(['-E', '-o', String.raw`\d+`, 'input.txt'], {
            'input.txt': ['abc123def', 'no digits', '456']
        })).toBe('123\n456\n');
    });

    test('-o / --only-matching — each match on a line with multiple matches gets its own output line', () => {
        expect(runMultiFileGrep(['-E', '-o', String.raw`\d+`, 'input.txt'], {
            'input.txt': ['abc123def456', 'no digits']
        })).toBe('123\n456\n');
    });

    // --- quiet mode --------------------------------------------------------

    test.skip('-q / --quiet — exits 0 on first match, produces no output', () => {
        const result = runMultiFileGrepRaw(['-q', 'needle', 'input.txt'], {
            'input.txt': ['alpha', 'needle here', 'omega']
        });
        expect(result.status).toBe(0);
        expect(result.stdout).toBe('');
    });

    test('-q / --quiet — exits 1 on no match, produces no output', () => {
        const result = runMultiFileGrepRaw(['-q', 'needle', 'input.txt'], {
            'input.txt': ['alpha', 'beta', 'gamma']
        });
        expect(result.status).toBe(1);
        expect(result.stdout).toBe('');
    });

    // --- explicit pattern via -e -------------------------------------------

    test('-e PATTERN — accepts pattern via flag instead of positional argument', () => {
        expect(runMultiFileGrep(['-e', 'needle', 'input.txt'], {
            'input.txt': ['needle here', 'haystack']
        })).toBe('needle here\n');
    });

    test('multiple -e flags — matches any line satisfying at least one pattern', () => {
        expect(runMultiFileGrep(['-e', 'cat', '-e', 'dog', 'input.txt'], {
            'input.txt': ['cat', 'dog', 'bird', 'catdog']
        })).toBe('cat\ndog\ncatdog\n');
    });

    // --- error handling ----------------------------------------------------

    test('missing file — exits code 2 but outputs matches from accessible files', () => {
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

    test('explicitly selects fixed-string mode with -F', () => {
        // -F treats regex characters literally
        expect(runGrep(['-F', '^a'], ['^a'])).toBe('^a\n');
    });

    test('explicitly selects extended regex mode with -E', () => {
        expect(runGrep(['-E', 'a+'], ['aaa'])).toBe('aaa\n');
    });

    test.skip('throws or exits with 2 when no pattern is provided', () => {
        const res = runGrepRaw([], ['some line']);
        expect(res.status).toBe(2);
        expect(res.stderr).toContain('usage'); // or a similar error message
    });

    test.skip('accepts empty pattern in -F mode (matches every line)', () => {
        const lines = ['hello', 'world'];
        expect(runGrep(['-F', ''], lines)).toBe('hello\nworld\n');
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

    test('-v inverts the match', () => {
        expect(runGrep(['-F', '-v', 'cat'], ['cat', 'dog'])).toBe('dog\n');
    });

    test('-c counts matching lines', () => {
        expect(runGrep(['-F', '-c', 'cat'], ['cat', 'dog', 'cat'])).toBe('2\n');
    });

    test('-o shows only the matching part', () => {
        expect(runGrep(['-F', '-o', 'cat'], ['the cat sat'])).toBe('cat\n');
    });

    test('-o with multiple matches on one line outputs each on its own line', () => {
        expect(runGrep(['-F', '-o', 'cat'], ['catcat'])).toBe('cat\ncat\n');
    });

    test.skip('-n prefixes line numbers', () => {
        expect(runGrep(['-F', '-n', 'cat'], ['dog', 'cat'])).toBe('2:cat\n');
    });

    test.skip('-n with -o still prefixes the line number for each match', () => {
        const out = runGrep(['-F', '-n', '-o', 'cat'], ['dog', 'catcat']);
        expect(out).toBe('2:cat\n2:cat\n');
    });

    test('-i works with -F', () => {
        expect(runGrep(['-F', '-i', 'Cat'], ['cat'])).toBe('cat\n');
    });

    test('-i works with -E', () => {
        expect(runGrep(['-E', '-i', 'a+'], ['AAA'])).toBe('AAA\n');
    });

    test('-v and -c combined count non-matching lines', () => {
        expect(runGrep(['-F', '-v', '-c', 'cat'], ['cat', 'dog', 'bird'])).toBe('2\n');
    });

    test('-c outputs 0 when no lines match', () => {
        expect(runGrep(['-F', '-c', 'xyz'], ['abc'])).toBe('0\n');
    });

    // Error when combining mutually exclusive flags
    test.skip('exits with 2 when combining -v and -o (incompatible)', () => {
        const res = runGrepRaw(['-F', '-v', '-o', 'cat'], ['abc']);
        expect(res.status).toBe(2);
        expect(res.stderr).toMatch(/cannot combine/i);
    });

    test.skip('exits with 2 when combining -c and -o (incompatible)', () => {
        const res = runGrepRaw(['-F', '-c', '-o', 'cat'], ['abc']);
        expect(res.status).toBe(2);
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

    test.skip('--color=auto behaves like always when stdout is a terminal', () => {
        // Simulate a tty – implementation may depend on isatty, but we can
        // still test that the code path adds ANSI codes. Adjust if needed.
        const out = runGrep(['-F', '--color=auto', 'cat'], ['the cat sat']);
        // If you can’t guarantee auto = always in the test env, treat it as a
        // potential behaviour; but ideally set up a flag to force terminal.
        // For simplicity, we just verify no error and it doesn't equal plain line.
        expect(out).not.toBe('the cat sat\n');
    });

    test('coloring works with -o and multiple matches', () => {
        const out = runGrep(['-F', '--color=always', '-o', 'cat'], ['catcat']);
        const red = '\x1b[01;31m';
        const reset = '\x1b[m';
        expect(out).toBe(`${red}cat${reset}\n${red}cat${reset}\n`);
    });

    test('colors entire match even when pattern contains special chars', () => {
        const out = runGrep(['-F', '--color=always', '^'], ['a^b']);
        const red = '\x1b[01;31m';
        const reset = '\x1b[m';
        expect(out).toBe(`a${red}^${reset}b\n`);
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

    test('rejects invalid basic regex syntax (-G)', () => {
        const res = runGrepRaw(['-G', '['], ['test']);
        expect(res.status).toBe(2);
        expect(res.stderr).toContain('Invalid regular expression');
    });

    test.skip('rejects empty regex pattern in -E (invalid regex)', () => {
        // Some implementations treat empty pattern as invalid, others as match‑all.
        // Adjust based on your expected behaviour.
        const res = runGrepRaw(['-E', ''], ['test']);
        // if invalid:
        expect(res.status).toBe(2);
        expect(res.stderr).toContain('Invalid regular expression');
    });

    test('rejects patterns over limit for -G', () => {
        const long = 'a'.repeat(10001);
        const res = runGrepRaw(['-G', long], ['test']);
        expect(res.status).toBe(2);
        expect(res.stderr).toContain('pattern is too long');
    });

    test('rejects patterns over limit for -E', () => {
        const long = 'a'.repeat(10001);
        const res = runGrepRaw(['-E', long], ['test']);
        expect(res.status).toBe(2);
        expect(res.stderr).toContain('pattern is too long');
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

    test('-w with -G (basic regex) enforces word boundaries', () => {
        const lines = ['needle here', 'needle123', 'needle_', '_needle'];
        expect(runGrep(['-G', '-w', 'needle'], lines)).toBe('needle here\n');
    });

    test('-w with -E (extended regex) enforces word boundaries', () => {
        const lines = ['cat', 'copycat', 'cat_', 'cat!'];
        expect(runGrep(['-E', '-w', 'cat'], lines)).toBe('cat\ncat!\n');
    });

    test('-x with -G matches whole line using basic regex', () => {
        expect(runGrep(['-G', '-x', 'c.t'], ['cat', 'cot', 'catapult'])).toBe('cat\ncot\n');
    });

    test('-x with -E matches whole line using extended regex', () => {
        expect(runGrep(['-E', '-x', 'c.t'], ['cat', 'cot', 'catapult'])).toBe('cat\ncot\n');
    });

    test.skip('-w and -x together with regex patterns', () => {
        // The whole line must be a single “word” that matches the pattern
        expect(runGrep(['-E', '-w', '-x', 'c.t'], ['cat', 'c t', 'cat '])).toBe('cat\n');
        expect(runGrep(['-F', '-w', '-x', 'needle'], ['needle', ' needle'])).toBe('needle\n');
    });
});

describe('-w, --word-regexp', () => {
    test('-w with -v selects lines without a whole-word match', () => {
        const lines = ['needle', 'needlework', 'no match'];
        expect(runGrep(['-w', '-v', 'needle'], lines)).toBe('needlework\nno match\n');
    });

    test('-w with -c and -i counts case-insensitive whole words', () => {
        const lines = ['Needle', 'needlework', 'NEEDLE'];
        expect(runGrep(['-w', '-i', '-c', 'needle'], lines)).toBe('2\n');
    });

    test('-w with pattern containing only non-word characters', () => {
        // Should match when surrounded by word boundaries (i.e., white space or line edges)
        const lines = ['@@', 'a@@b', 'x@@', '@@x', 'hi @@ there'];
        expect(runGrep(['-w', '-F', '@@'], lines)).toBe('@@\nhi @@ there\n');
    });

    test.skip('-w with pattern that contains mixed word/non-word at edges', () => {
        // e.g., "#tag" – the '#' is non-word, 'tag' is word. The whole pattern must be a "word".
        // A word boundary exists before '#' if preceded by non-word/start, and after 'g' if followed by non-word/end.
        const lines = ['#tag', 'x#tag', '#tagx', 'a#tag b'];
        expect(runGrep(['-w', '-F', '#tag'], lines)).toBe('#tag\na#tag b\n');
    });

    test('-w with empty pattern in -F (matches all lines because empty word boundary?)', () => {
        // grep with -w '' should match lines that contain at least one word boundary?
        // Typically, grep -w '' matches nothing because empty pattern is invalid.
        // We'll adjust based on your implementation; often it is rejected or returns nothing.
        const output = runGrep(['-w', '-F', ''], ['anything']);
        expect(output).toBe('');
    });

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

describe('Edge cases and robustness', () => {
    test('works with empty line list', () => {
        expect(runGrep(['-F', 'cat'], [])).toBe('');
    });

    test.skip('line with only a newline (empty string in array)', () => {
        const lines = [''];
        // Does it match? For pattern '' with -F, empty pattern matches everywhere, so yes.
        expect(runGrep(['-F', ''], lines)).toBe('\n');
        // For non-empty pattern, no match.
        expect(runGrep(['-F', 'cat'], lines)).toBe('');
    });

    test('very long line (e.g., 100k chars)', () => {
        const longLine = 'a'.repeat(100000) + 'cat' + 'b'.repeat(100000);
        const output = runGrep(['-F', 'cat'], [longLine]);
        expect(output).toBe(longLine + '\n');
    });

    test('exit code 0 when at least one line matches', () => {
        const res = runGrepRaw(['-F', 'cat'], ['cat']);
        expect(res.status).toBe(0);
    });

    test('exit code 1 when no line matches', () => {
        const res = runGrepRaw(['-F', 'cat'], ['dog']);
        expect(res.status).toBe(1);
    });

    test('multiple -e flags with -v inverts all patterns', () => {
        const output = runGrep(['-F', '-v', '-e', 'cat', '-e', 'dog'], ['cat', 'dog', 'bird']);
        expect(output).toBe('bird\n');
    });

    test('handles pattern that is a substring of the line multiple times', () => {
        const output = runGrep(['-F', '-o', 'a'], ['banana']);
        expect(output).toBe('a\na\na\n');
    });

    test.skip('color codes do not break line counting with -n', () => {
        const out = runGrep(['-F', '-n', '--color=always', 'cat'], ['dog', 'cat']);
        // Line number should appear before ANSI codes
        expect(out).toMatch(/^2:.*cat/m);
    });
});