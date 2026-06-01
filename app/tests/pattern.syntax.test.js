import {getMatchesWithIndexes, Matcher, matchPattern} from '../match/matcher.js';

describe('Pattern Syntax Modes', () => {
    test('-F Fixed Strings: literal match', () => {
        expect(matchPattern('hello.world', 'hello.world', 'F')).toBe(true);
        expect(matchPattern('hello_world', 'hello.world', 'F')).toBe(false);
    });

    test('-G Basic Regular Expressions: literal plus vs escaped plus', () => {
        expect(matchPattern('a+', 'a+', 'G')).toBe(true);
        expect(matchPattern('aaa', 'a+', 'G')).toBe(false);
        expect(matchPattern('aaa', 'a\\+', 'G')).toBe(true);
    });

    test('-E Extended Regular Expressions: plus acts as quantifier', () => {
        expect(matchPattern('aaa', 'a+', 'E')).toBe(true);
        expect(matchPattern('b', 'a+', 'E')).toBe(false);
    });

    test('-P Perl-compatible Regular Expressions: lookahead support', () => {
        expect(matchPattern('123', String.raw`\d(?=3)`, 'P')).toBe(true);
        expect(matchPattern('124', String.raw`\d(?=3)`, 'P')).toBe(false);
    });
});

describe('Pattern safety', () => {
    test('invalid regex patterns fail during matcher construction', () => {
        expect(() => new Matcher({pattern: '(', mode: 'E'})).toThrow('Invalid regular expression');
    });

    test('patterns over the configured limit are rejected', () => {
        const pattern = 'a'.repeat(Matcher.MAX_PATTERN_LENGTH + 1);

        expect(() => new Matcher({pattern, mode: 'F'})).toThrow('pattern is too long');
    });

    test('global matching advances after zero-length matches', () => {
        expect(getMatchesWithIndexes('ab', String.raw`\d?`, 'E')).toEqual([
            {text: '', index: 0},
            {text: '', index: 1},
            {text: '', index: 2},
        ]);
    });
});
