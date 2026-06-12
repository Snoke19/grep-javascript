import {Matcher} from '../match/matcher.js';
import {Flags} from "../settings/flags.js";

function matchPattern(inputLine, pattern, mode = 'E', ignoreCase = false, shouldColor = false, wordRegexp = false, lineRegexp = false) {
    return new Matcher(new Flags({
            mode: mode,
            patterns: Array.isArray(pattern) ? pattern : [pattern],
            ignoreCase: ignoreCase,
            shouldColor: shouldColor,
            wordRegexp: wordRegexp,
            lineRegexp: lineRegexp
        }
    )).match(inputLine);
}

describe('Matcher constructor', () => {
    test('accepts a single pattern string', () => {
        expect(matchPattern('abc', 'abc', 'F')).toBe(true);
    });

    test('accepts an array of patterns', () => {
        expect(matchPattern('abc', ['abc', 'def'], 'F')).toBe(true);
        expect(matchPattern('def', ['abc', 'def'], 'F')).toBe(true);
        expect(matchPattern('xyz', ['abc', 'def'], 'F')).toBe(false);
    });

    test('accepts a Flags-like object', () => {
        expect(matchPattern('hello', ['hello', 'world'], 'F', false, true)).toBe(true);
        expect(matchPattern('world', ['hello', 'world'], 'F', false, true)).toBe(true);
    });

    test('defaults plain object mode to extended regular expressions', () => {
        expect(matchPattern('aaa', 'a+')).toBe(true);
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
        // Assert that the literal sequence "\d" matches itself
        expect(matchPattern(String.raw`\d`, String.raw`\d`, 'F')).toBe(true);

        // Assert that a digit like '5' does NOT match, proving it's treating it as raw text
        expect(matchPattern('5', String.raw`\d`, 'F')).toBe(false);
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
        // Double the backslashes so the JS engine reads a single trailing backslash safely
        expect(matchPattern('abc\\', 'abc\\', 'G')).toBe(true);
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
        // Assert that 'cat' does NOT match 'dog'
        expect(matchPattern('dog', 'cat', 'F')).toBe(false);

        // Assert that 'cat' matches when embedded in a sentence
        expect(matchPattern('the cat sat', 'cat', 'F')).toBe(true);
    });

    test('ignoreCase matches input that differs only by case', () => {
        // Assert that when ignoreCase is true (using matchPattern wrapper), it matches case-insensitively
        expect(matchPattern('aged top', 'Aged', 'G', true)).toBe(true);
    });

    test('ignoreCase matches input that differs only by case', () => {
        expect(matchPattern('aged top', 'Aged', 'G', false)).toBe(false);
    });

    test('getMatches returns every non-overlapping match', () => {
        const matcher = new Matcher(new Flags({mode: 'E', patterns: ['a+']}));
        expect(matcher.getMatches('a baa aaa')).toEqual(['a', 'aa', 'aaa']);
    });

    test('getMatchesWithIndexes returns text and start index', () => {
        const matcher = new Matcher(new Flags({mode: 'E', patterns: ['a+']}));
        expect(matcher.getMatchesWithIndexes('a baa aaa')).toEqual([
            {text: 'a', index: 0},
            {text: 'aa', index: 3},
            {text: 'aaa', index: 6},
        ]);
    });

    test('repeated global match calls do not leak regex state', () => {
        const matcher = new Matcher(new Flags({mode: 'F', patterns: ['a']}));

        expect(matcher.getMatches('banana')).toEqual(['a', 'a', 'a']);
        expect(matcher.getMatches('banana')).toEqual(['a', 'a', 'a']);
    });

    test('getFirstMatch returns the first match or null', () => {
        const matcher = new Matcher(new Flags({mode: 'E', patterns: ['a+']}));
        const missingMatcher = new Matcher(new Flags({mode: 'F', patterns: ['z']}));

        expect(matcher.getFirstMatch('baaab')).toEqual({text: 'aaa', index: 1});
        expect(missingMatcher.getFirstMatch('abc')).toBeNull();
    });

    test('zero-length global matches advance instead of looping forever', () => {
        const matcher = new Matcher(new Flags({mode: 'E', patterns: ['\\d?']}));

        expect(matcher.getMatchesWithIndexes('ab')).toEqual([
            {text: '', index: 0},
            {text: '', index: 1},
            {text: '', index: 2},
        ]);
    });
});

describe('Matcher highlighting', () => {
    test('wraps matched text with ANSI color codes when color is enabled', () => {
        const matcher = new Matcher(new Flags({patterns: ['cat'], mode: 'F', shouldColor: true}));

        expect(matcher.highlight('the cat sat')).toBe('the \x1b[01;31mcat\x1b[m sat');
    });

    test('returns the original line when color is disabled', () => {
        const matcher = new Matcher(new Flags({patterns: ['cat'], mode: 'F', shouldColor: false}));

        expect(matcher.highlight('the cat sat')).toBe('the cat sat');
    });
});

describe('Pattern validation', () => {
    test('rejects invalid regex syntax', () => {
        // An unclosed parenthesis is invalid in Extended Regex mode ('E')
        const flags = new Flags({patterns: ['('], mode: 'E'});

        expect(() => new Matcher(flags)).toThrow('Invalid regular expression');
    });

    test('rejects non-string patterns', () => {
        // Your _validatePatterns throws an explicit error if any item isn't a string
        const badFlags1 = new Flags({patterns: [123], mode: 'F'});
        const badFlags2 = new Flags({patterns: ['abc', 123], mode: 'F'});

        expect(() => new Matcher(badFlags1)).toThrow('pattern must be a string');
        expect(() => new Matcher(badFlags2)).toThrow('pattern must be a string');
    });

    test('rejects patterns over the configured limit', () => {
        const oversizedPattern = 'a'.repeat(Matcher.MAX_PATTERN_LENGTH + 1);
        const flags = new Flags({patterns: [oversizedPattern], mode: 'F'});

        expect(() => new Matcher(flags)).toThrow('pattern is too long');
    });
});

describe('Word and Line Regexp boundaries', () => {
    test('wordRegexp enforces word boundaries', () => {
        // matchPattern(inputLine, pattern, mode, ignoreCase, shouldColor, wordRegexp, lineRegexp)
        expect(matchPattern('needle here', 'needle', 'F', false, false, true, false)).toBe(true);
        expect(matchPattern('haystackneedlehere', 'needle', 'F', false, false, true, false)).toBe(false);
        expect(matchPattern('foo_needle_bar', 'needle', 'F', false, false, true, false)).toBe(false);
        expect(matchPattern('a.b works', 'a.b', 'F', false, false, true, false)).toBe(true);
        expect(matchPattern('axb', 'a.b', 'F', false, false, true, false)).toBe(false);
    });

    test('lineRegexp enforces whole line boundaries', () => {
        expect(matchPattern('needle', 'needle', 'F', false, false, false, true)).toBe(true);
        expect(matchPattern('needle here', 'needle', 'F', false, false, false, true)).toBe(false);
        expect(matchPattern('a.b', 'a.b', 'F', false, false, false, true)).toBe(true);
        expect(matchPattern('axb', 'a.b', 'F', false, false, false, true)).toBe(false);
        
        // With regex
        expect(matchPattern('cat', 'c.t', 'E', false, false, false, true)).toBe(true);
        expect(matchPattern('catapult', 'c.t', 'E', false, false, false, true)).toBe(false);
    });

    test('wordRegexp and lineRegexp combined enforce both exact line and word', () => {
        expect(matchPattern('needle', 'needle', 'F', false, false, true, true)).toBe(true);
        expect(matchPattern(' needle ', 'needle', 'F', false, false, true, true)).toBe(false);
        expect(matchPattern('foo needle bar', 'needle', 'F', false, false, true, true)).toBe(false);
    });
});
