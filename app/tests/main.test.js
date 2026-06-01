import {matchPattern} from '../match/matcher.js';

describe('matchPattern', () => {
    test('single character pattern - match', () => {
        expect(matchPattern('hello', 'e')).toBe(true);
    });

    test('single character pattern - no match', () => {
        expect(matchPattern('hello', 'x')).toBe(false);
    });

    test('digit pattern String.raw`\\d` - match', () => {
        expect(matchPattern('abc123', String.raw`\d`)).toBe(true);
    });

    test('digit pattern String.raw`\\d` - no match', () => {
        expect(matchPattern('abcxyz', String.raw`\d`)).toBe(false);
    });


    // ---------------------------- \w tests ----------------------------
    test('word pattern String.raw`\\w` - letter match', () => {
        expect(matchPattern('hello_world', String.raw`\w`)).toBe(true);
    });

    test('word pattern String.raw`\\w` - underscore match', () => {
        expect(matchPattern('_test_', String.raw`\w`)).toBe(true);
    });

    test('word pattern String.raw`\\w` - alphanumeric and underscore match', () => {
        expect(matchPattern('alpha_num3ric', String.raw`\w`)).toBe(true);
    });

    test('word pattern String.raw`\\w` - letters and digits match', () => {
        expect(matchPattern('foo101', String.raw`\w`)).toBe(true);
    });

    test('word pattern String.raw`\\w` - no word characters', () => {
        expect(matchPattern('$!?', String.raw`\w`)).toBe(false);
    });

    test('word pattern String.raw`\\w` - no match', () => {
        expect(matchPattern('!!!', String.raw`\w`)).toBe(false);
    });
    // ---------------------------- \w tests ----------------------------


    // ---------------------------- [] tests ----------------------------
    test('[abc] matches apple', () => {
        expect(matchPattern('apple', String.raw`[abc]`)).toBe(true);
    });

    test('[abc] matches cab', () => {
        expect(matchPattern('cab', String.raw`[abc]`)).toBe(true);
    });

    test('[abc] does not match dog', () => {
        expect(matchPattern('dog', String.raw`[abc]`)).toBe(false);
    });

    test('[123] matches a1b2c3', () => {
        expect(matchPattern('a1b2c3', String.raw`[123]`)).toBe(true);
    });

    test('[123] does not match abc', () => {
        expect(matchPattern('abc', String.raw`[123]`)).toBe(false);
    });
    // ---------------------------- [] tests ----------------------------

    // ---------------------------- [^] tests ----------------------------
    test('[^abc] matches cat', () => {
        expect(matchPattern('cat', String.raw`[^abc]`)).toBe(true);
    });

    test('[^abc] does not match cab', () => {
        expect(matchPattern('cab', String.raw`[^abc]`)).toBe(false);
    });

    test('[^123] matches a1b2c3 because letters are not digits', () => {
        expect(matchPattern('a1b2c3', String.raw`[^123]`)).toBe(true);
    });

    test('[^123] does not match 123', () => {
        expect(matchPattern('123', String.raw`[^123]`)).toBe(false);
    });
    // ---------------------------- [^] tests ----------------------------

    // ---------------------------- sequence tests ----------------------------
    test('String.raw`\\d` apple matches "1 apple"', () => {
        expect(matchPattern('1 apple', String.raw`\d apple`)).toBe(true);
    });

    test('String.raw`\\d` apple does not match "1 orange"', () => {
        expect(matchPattern('1 orange', String.raw`\d apple`)).toBe(false);
    });

    test('String.raw`\\d\\d\\d` apples matches sentence with 100 apples', () => {
        expect(matchPattern('I got 100 apples from the store', String.raw`\d\d\d apples`)).toBe(true);
    });

    test('String.raw`\\d\\d\\d` apples does not match when only one digit present', () => {
        expect(matchPattern('I got 1 apple from the store', String.raw`\d\d\d apples`)).toBe(false);
    });

    test('String.raw`\\d \\w\\w\\ws` matches "4 cats"', () => {
        expect(matchPattern('4 cats', String.raw`\d \w\w\ws`)).toBe(true);
    });

    test('String.raw`\\d \\w\\w\\ws` does not match "1 dog"', () => {
        expect(matchPattern('1 dog', String.raw`\d \w\w\ws`)).toBe(false);
    });
    // ---------------------------- sequence tests ----------------------------

    // ---------------------------- quantifier tests ----------------------------
    test('a+ matches "apple"', () => {
        expect(matchPattern('apple', String.raw`a+`)).toBe(true);
    });

    test('a+ matches "SaaS"', () => {
        expect(matchPattern('SaaS', String.raw`a+`)).toBe(true);
    });

    test('a+ does not match "dog"', () => {
        expect(matchPattern('dog', String.raw`a+`)).toBe(false);
    });

    test('ca+ts matches "cats"', () => {
        expect(matchPattern('cats', String.raw`ca+ts`)).toBe(true);
    });

    test('ca+ts matches "caats"', () => {
        expect(matchPattern('caats', String.raw`ca+ts`)).toBe(true);
    });

    test('ca+ts does not match "cts"', () => {
        expect(matchPattern('cts', String.raw`ca+ts`)).toBe(false);
    });

    test('String.raw`\\d+` matches "123"', () => {
        expect(matchPattern('123', String.raw`\d+`)).toBe(true);
    });

    test('dogs? matches "dog"', () => {
        expect(matchPattern('dog', String.raw`dogs?`)).toBe(true);
    });

    test('dogs? matches "dogs"', () => {
        expect(matchPattern('dogs', String.raw`dogs?`)).toBe(true);
    });

    test('dogs? does not match "cat"', () => {
        expect(matchPattern('cat', String.raw`dogs?`)).toBe(false);
    });

    test('colou?r matches "color"', () => {
        expect(matchPattern('color', String.raw`colou?r`)).toBe(true);
    });

    test('colou?r matches "colour"', () => {
        expect(matchPattern('colour', String.raw`colou?r`)).toBe(true);
    });

    test('String.raw`\\d?` matches "5"', () => {
        expect(matchPattern('5', String.raw`\d?`)).toBe(true);
    });

    test('String.raw`\\d?` matches empty string', () => {
        expect(matchPattern('', String.raw`\d?`)).toBe(true);
    });
    // ---------------------------- quantifier tests ----------------------------

    // ---------------------------- wildcard tests ----------------------------
    test('d.g matches "dog"', () => {
        expect(matchPattern('dog', String.raw`d.g`)).toBe(true);
    });

    test('d.g matches "dag"', () => {
        expect(matchPattern('dag', String.raw`d.g`)).toBe(true);
    });

    test('d.g matches "d9g"', () => {
        expect(matchPattern('d9g', String.raw`d.g`)).toBe(true);
    });

    test('d.g does not match "cog"', () => {
        expect(matchPattern('cog', String.raw`d.g`)).toBe(false);
    });

    test('d.g does not match "dg"', () => {
        expect(matchPattern('dg', String.raw`d.g`)).toBe(false);
    });

    test('... matches "cat"', () => {
        expect(matchPattern('cat', String.raw`...`)).toBe(true);
    });

    test('String.raw`.\\d.` matches "a1b"', () => {
        expect(matchPattern('a1b', String.raw`.\d.`)).toBe(true);
    });
    // ---------------------------- wildcard tests ----------------------------

    // ----------------------------- anchor tests -----------------------------
    test('^log matches "log" at start', () => {
        expect(matchPattern('log', String.raw`^log`)).toBe(true);
    });

    test('^log matches "logs" at start', () => {
        expect(matchPattern('logs', String.raw`^log`)).toBe(true);
    });

    test('^log does not match "slog"', () => {
        expect(matchPattern('slog', String.raw`^log`)).toBe(false);
    });

    test('String.raw`^\\d\\d\\d` matches "123abc" at start', () => {
        expect(matchPattern('123abc', String.raw`^\d\d\d`)).toBe(true);
    });

    test('String.raw`^\\d\\d\\d` does not match when digits are not at start', () => {
        expect(matchPattern('abc123', String.raw`^\d\d\d`)).toBe(false);
    });

    test('dog$ matches "dog" at end', () => {
        expect(matchPattern('dog', String.raw`dog$`)).toBe(true);
    });

    test('dog$ matches "hotdog" at end', () => {
        expect(matchPattern('hotdog', String.raw`dog$`)).toBe(true);
    });

    test('dog$ does not match "dogs" at end', () => {
        expect(matchPattern('dogs', String.raw`dog$`)).toBe(false);
    });

    test('String.raw`\\d\\d\\d$` matches "abc123" at end', () => {
        expect(matchPattern('abc123', String.raw`\d\d\d$`)).toBe(true);
    });

    test('String.raw`\\w\\w\\w$` does not match "abc123@" at end', () => {
        expect(matchPattern('abc123@', String.raw`\w\w\w$`)).toBe(false);
    });

    test('String.raw`\\w\\w\\w$` matches "abc123cde" at end', () => {
        expect(matchPattern('abc123cde', String.raw`\w\w\w$`)).toBe(true);
    });
    // ----------------------------- anchor tests -----------------------------

    // test('unknown pattern - throws error', () => {
    //     expect(() => matchPattern('test', 'abc')).toThrow('Unhandled pattern abc');
    // });
});

describe('Alternation Operator (|)', () => {

    // 1. Basic Alternation Tests
    describe('Basic behavior (cat|dog)', () => {
        const pattern = String.raw`(cat|dog)`;

        test('matches the first alternative "cat"', () => {
            expect(matchPattern('cat', pattern)).toBe(true);
        });

        test('matches the second alternative "dog"', () => {
            expect(matchPattern('dog', pattern)).toBe(true);
        });

        test('does not match an completely unrelated string "apple"', () => {
            expect(matchPattern('apple', pattern)).toBe(false);
        });

        test('matches if the input contains one of the alternatives ("doghouse")', () => {
            expect(matchPattern('doghouse', pattern)).toBe(true);
        });
    });

    // 2. Embedded Alternation Tests
    describe('Alternation inside a sentence context', () => {
        const pattern = String.raw`I like (cats|dogs)`;

        test('matches prefix with first alternative', () => {
            expect(matchPattern('I like cats', pattern)).toBe(true);
        });

        test('matches prefix with second alternative', () => {
            expect(matchPattern('I like dogs', pattern)).toBe(true);
        });

        test('does not match if the surrounding context is wrong', () => {
            expect(matchPattern('I hate cats', pattern)).toBe(false);
        });
    });

    // 3. Multi-option Alternation Tests
    describe('Multiple alternatives (red|blue|green)', () => {
        const pattern = String.raw`(red|blue|green)`;

        test('matches a middle alternative ("blue")', () => {
            expect(matchPattern('blue', pattern)).toBe(true);
        });

        test('matches a trailing alternative ("green")', () => {
            expect(matchPattern('green', pattern)).toBe(true);
        });
    });
});