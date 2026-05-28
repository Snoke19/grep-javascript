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

    test('word pattern String.raw`\\w` - letter match', () => {
        expect(matchPattern('hello_world', String.raw`\w`)).toBe(true);
    });

    test('word pattern String.raw`\\w` - underscore match', () => {
        expect(matchPattern('_test_', String.raw`\w`)).toBe(true);
    });

    test('word pattern String.raw`\\w` - no match', () => {
        expect(matchPattern('!!!', String.raw`\w`)).toBe(false);
    });

    test('unknown pattern - throws error', () => {
        expect(() => matchPattern('test', 'abc')).toThrow('Unhandled pattern abc');
    });
});
