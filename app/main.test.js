import { matchPattern } from './matcher.js';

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

    // test('unknown pattern - throws error', () => {
    //     expect(() => matchPattern('test', 'abc')).toThrow('Unhandled pattern abc');
    // });
});
