import {Matcher} from '../match/matcher.js';

function matchPattern(inputLine, pattern, mode = 'E') {
    return new Matcher({pattern, mode}).match(inputLine);
}

describe('Matcher constructor', () => {
    test('accepts a single pattern string', () => {
        const matcher = new Matcher({pattern: 'abc', mode: 'F'});

        expect(matcher.match('abc')).toBe(true);
    });

    test('accepts an array of patterns', () => {
        const matcher = new Matcher({pattern: ['abc', 'def'], mode: 'F'});

        expect(matcher.match('abc')).toBe(true);
        expect(matcher.match('def')).toBe(true);
        expect(matcher.match('xyz')).toBe(false);
    });

    test('accepts a Flags-like object', () => {
        const matcher = new Matcher({
            getPatterns: () => ['hello', 'world'],
            getMode: () => 'F',
            getShouldColor: () => true,
        });

        expect(matcher.match('hello')).toBe(true);
        expect(matcher.match('world')).toBe(true);
        expect(matcher.shouldColor).toBe(true);
    });

    test('defaults plain object mode to extended regular expressions', () => {
        const matcher = new Matcher({pattern: 'a+'});

        expect(matcher.match('aaa')).toBe(true);
    });
});

describe('Mode F - fixed strings', () => {
    test('matches regex metacharacters literally', () => {
        expect(matchPattern('hello.world', 'hello.world', 'F')).toBe(true);
        expect(matchPattern('hello_world', 'hello.world', 'F')).toBe(false);
        expect(matchPattern('(test)', '(test)', 'F')).toBe(true);
        expect(matchPattern('a+*', 'a+*', 'F')).toBe(true);
    });

    test('matches a literal backslash sequence', () => {
        const matcher = new Matcher({pattern: String.raw`\d`, mode: 'F'});

        expect(matcher.match(String.raw`\d`)).toBe(true);
        expect(matcher.match('5')).toBe(false);
    });
});

describe('Mode G - basic regular expressions', () => {
    test('treats unescaped extended operators as literals', () => {
        expect(matchPattern('a+', 'a+', 'G')).toBe(true);
        expect(matchPattern('aaa', 'a+', 'G')).toBe(false);
        expect(matchPattern('a|b', 'a|b', 'G')).toBe(true);
        expect(matchPattern('(test)', '(test)', 'G')).toBe(true);
    });

    test('uses escaped BRE operators as regex operators', () => {
        expect(matchPattern('aaa', String.raw`a\+`, 'G')).toBe(true);
        expect(matchPattern('a', String.raw`a\|b`, 'G')).toBe(true);
        expect(matchPattern('b', String.raw`a\|b`, 'G')).toBe(true);
    });

    test('preserves JavaScript character escapes', () => {
        expect(matchPattern('5', String.raw`\d`, 'G')).toBe(true);
        expect(matchPattern('a', String.raw`\d`, 'G')).toBe(false);
        expect(matchPattern('hello', String.raw`\w`, 'G')).toBe(true);
    });

    test('handles a trailing backslash as a literal backslash', () => {
        const matcher = new Matcher({pattern: 'abc\\', mode: 'G'});

        expect(matcher.match('abc\\')).toBe(true);
    });
});

describe('Mode E - extended regular expressions', () => {
    test('supports character classes and negated character classes', () => {
        expect(matchPattern('apple', String.raw`[abc]`, 'E')).toBe(true);
        expect(matchPattern('dog', String.raw`[abc]`, 'E')).toBe(false);
        expect(matchPattern('cat', String.raw`[^abc]`, 'E')).toBe(true);
        expect(matchPattern('cab', String.raw`[^abc]`, 'E')).toBe(false);
    });

    test('supports sequences of digit and word escapes', () => {
        expect(matchPattern('1 apple', String.raw`\d apple`, 'E')).toBe(true);
        expect(matchPattern('1 orange', String.raw`\d apple`, 'E')).toBe(false);
        expect(matchPattern('I got 100 apples', String.raw`\d\d\d apples`, 'E')).toBe(true);
        expect(matchPattern('4 cats', String.raw`\d \w\w\ws`, 'E')).toBe(true);
    });

    test('supports quantifiers', () => {
        expect(matchPattern('apple', String.raw`a+`, 'E')).toBe(true);
        expect(matchPattern('dog', String.raw`a+`, 'E')).toBe(false);
        expect(matchPattern('dog', String.raw`dogs?`, 'E')).toBe(true);
        expect(matchPattern('dogs', String.raw`dogs?`, 'E')).toBe(true);
        expect(matchPattern('color', String.raw`colou?r`, 'E')).toBe(true);
        expect(matchPattern('colour', String.raw`colou?r`, 'E')).toBe(true);
    });

    test('supports wildcard and anchors', () => {
        expect(matchPattern('dog', String.raw`d.g`, 'E')).toBe(true);
        expect(matchPattern('dg', String.raw`d.g`, 'E')).toBe(false);
        expect(matchPattern('logs', String.raw`^log`, 'E')).toBe(true);
        expect(matchPattern('slog', String.raw`^log`, 'E')).toBe(false);
        expect(matchPattern('hotdog', String.raw`dog$`, 'E')).toBe(true);
        expect(matchPattern('dogs', String.raw`dog$`, 'E')).toBe(false);
    });

    test('supports grouping and alternation', () => {
        expect(matchPattern('cat', String.raw`(cat|dog)`, 'E')).toBe(true);
        expect(matchPattern('doghouse', String.raw`(cat|dog)`, 'E')).toBe(true);
        expect(matchPattern('apple', String.raw`(cat|dog)`, 'E')).toBe(false);
        expect(matchPattern('I like cats', String.raw`I like (cats|dogs)`, 'E')).toBe(true);
    });
});

describe('Mode P - Perl-compatible regular expressions', () => {
    test('supports JavaScript regex features used as PCRE-like behavior', () => {
        expect(matchPattern('123', String.raw`\d(?=3)`, 'P')).toBe(true);
        expect(matchPattern('124', String.raw`\d(?=3)`, 'P')).toBe(false);
        expect(matchPattern('abab', String.raw`(?:ab)+`, 'P')).toBe(true);
    });
});

describe('Matcher match helpers', () => {
    test('match returns true when a pattern appears anywhere', () => {
        const matcher = new Matcher({pattern: 'cat', mode: 'F'});

        expect(matcher.match('the cat sat')).toBe(true);
        expect(matcher.match('dog')).toBe(false);
    });

    test('ignoreCase matches input that differs only by case', () => {
        const matcher = new Matcher({pattern: 'Aged', mode: 'G', ignoreCase: true});

        expect(matcher.match('aged top')).toBe(true);
    });

    test('ignoreCase matches input that differs only by case', () => {
        const matcher = new Matcher({pattern: 'Aged', mode: 'G', ignoreCase: false});

        expect(matcher.match('aged top')).toBe(false);
    });

    test('getMatches returns every non-overlapping match', () => {
        const matcher = new Matcher({pattern: 'a+', mode: 'E'});

        expect(matcher.getMatches('a baa aaa')).toEqual(['a', 'aa', 'aaa']);
    });

    test('getMatchesWithIndexes returns text and start index', () => {
        const matcher = new Matcher({pattern: 'a+', mode: 'E'});

        expect(matcher.getMatchesWithIndexes('a baa aaa')).toEqual([
            {text: 'a', index: 0},
            {text: 'aa', index: 3},
            {text: 'aaa', index: 6},
        ]);
    });

    test('repeated global match calls do not leak regex state', () => {
        const matcher = new Matcher({pattern: 'a', mode: 'F'});

        expect(matcher.getMatches('banana')).toEqual(['a', 'a', 'a']);
        expect(matcher.getMatches('banana')).toEqual(['a', 'a', 'a']);
    });

    test('getFirstMatch returns the first match or null', () => {
        const matcher = new Matcher({pattern: 'a+', mode: 'E'});
        const missingMatcher = new Matcher({pattern: 'z', mode: 'F'});

        expect(matcher.getFirstMatch('baaab')).toEqual({text: 'aaa', index: 1});
        expect(missingMatcher.getFirstMatch('abc')).toBeNull();
    });

    test('zero-length global matches advance instead of looping forever', () => {
        const matcher = new Matcher({pattern: String.raw`\d?`, mode: 'E'});

        expect(matcher.getMatchesWithIndexes('ab')).toEqual([
            {text: '', index: 0},
            {text: '', index: 1},
            {text: '', index: 2},
        ]);
    });
});

describe('Matcher highlighting', () => {
    test('wraps matched text with ANSI color codes when color is enabled', () => {
        const matcher = new Matcher({pattern: 'cat', mode: 'F', shouldColor: true});

        expect(matcher.highlight('the cat sat')).toBe('the \x1b[01;31mcat\x1b[m sat');
    });

    test('returns the original line when color is disabled', () => {
        const matcher = new Matcher({pattern: 'cat', mode: 'F'});

        expect(matcher.highlight('the cat sat')).toBe('the cat sat');
    });
});

describe('Pattern validation', () => {
    test('rejects invalid regex syntax', () => {
        expect(() => new Matcher({pattern: '(', mode: 'E'})).toThrow('Invalid regular expression');
    });

    test('rejects non-string patterns', () => {
        expect(() => new Matcher({pattern: 123})).toThrow('pattern must be a string');
        expect(() => new Matcher({pattern: ['abc', 123]})).toThrow('pattern must be a string');
    });

    test('rejects patterns over the configured limit', () => {
        const pattern = 'a'.repeat(Matcher.MAX_PATTERN_LENGTH + 1);

        expect(() => new Matcher({pattern, mode: 'F'})).toThrow('pattern is too long');
    });
});
