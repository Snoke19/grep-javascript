import {Command} from "commander";
import {main} from "./grep.js";

const EMPTY_SENTINEL = '\0EMPTY_PATTERN\0';
const argv = preprocessArgv(process.argv);

const program = new Command();

const opts = program
    .name('grep')
    .description('search for patterns in files')
    .version('1.0.0')

    .option('-E, --extended-regexp', 'Interpret PATTERNS as extended regular expressions (EREs, see below).')
    .option('-F, --fixed-strings', 'Interpret PATTERNS as fixed strings, not regular expressions.')
    .option('-G, --basic-regexp', 'Interpret PATTERNS as basic regular expressions (BREs, see below). This is the default.')
    .option('-P, --perl-regexp', 'Interpret PATTERNS as Perl-compatible regular expressions\n' +
        '              (PCREs).  This option is experimental when combined with\n' +
        '              the -z (--null-data) option, and grep -P may warn of\n' +
        '              unimplemented features.')

    .option('-e, --regexp <pattern>', 'specify pattern (can be used multiple times)', collect, [])
    .option('-f, --file <file>', 'read patterns from file (can be used multiple times)', collect, [])

    .option('-i, --ignore-case', 'Ignore case distinctions in patterns and input data, so\n' +
        '              that characters that differ only in case match each other.')
    .option('--no-ignore-case', 'Do not ignore case distinctions in patterns and input data.\n' +
        '              This is the default.  This option is useful for passing to\n' +
        '              shell scripts that already use -i, to cancel its effects\n' +
        '              because the two options override each other.')

    .option('-v, --invert-match', 'Invert the sense of matching, to select non-matching lines.')
    .option('-w, --word-regexp', 'Select only those lines containing matches that form whole\n' +
        '              words.  The test is that the matching substring must either\n' +
        '              be at the beginning of the line, or preceded by a non-word\n' +
        '              constituent character.  Similarly, it must be either at the\n' +
        '              end of the line or followed by a non-word constituent\n' +
        '              character.  Word-constituent characters are letters,\n' +
        '              digits, and the underscore.  This option has no effect if\n' +
        '              -x is also specified.')
    .option('-x, --line-regexp', 'Select only those matches that exactly match the whole\n' +
        '              line.  For a regular expression pattern, this is like\n' +
        '              parenthesizing the pattern and then surrounding it with ^\n' +
        '              and $.')

    .option('-c, --count', 'print only count of matching lines')
    .option('--color <when>', 'use markers to highlight matching strings', 'auto')
    .option('-L, --files-without-match', 'Suppress normal output; instead print the name of each\n' +
        '              input file from which no output would normally have been\n' +
        '              printed.')
    .option('-l, --files-with-matches', 'Suppress normal output; instead print the name of each\n' +
        '              input file from which output would normally have been\n' +
        '              printed.  Scanning each input file stops upon first match.')
    .option('-o, --only-matching', 'show only matching parts')

    .argument('[pattern]', 'pattern to search for when -e or -f is not used')
    .argument('[files...]', 'files to search')
    .parse(argv)
    .opts();

// Restore any empty patterns that were replaced with sentinels
if (opts.regexp) {
    opts.regexp = opts.regexp.map(p => p === EMPTY_SENTINEL ? '' : p);
}

const {patterns, files} = resolvePatternsAndFiles(opts, program.args);

(async () => {
    await main({
        mode: determineMode(opts),
        patterns,
        patternFiles: opts.file,
        ignoreCase: opts.ignoreCase,
        onlyMatching: opts.onlyMatching,
        invertMatch: opts.invertMatch,
        lineRegexp: opts.lineRegexp,
        wordRegexp: opts.wordRegexp,
        count: opts.count,
        shouldColor: shouldColor(opts.color),
        filesWithoutMatch: opts.filesWithoutMatch,
        filesWithMatches: opts.filesWithMatches,
        files,
    });
})();

function collect(value, previous) {
    return previous.concat([value]);
}

/**
 * Preprocess argv to handle empty -e arguments.
 * Replaces empty strings following -e/--regexp with a sentinel
 * that Commander.js will accept.
 */
function preprocessArgv(originalArgv) {
    const args = [...originalArgv];
    for (let i = 0; i < args.length; i++) {
        if ((args[i] === '-e' || args[i] === '--regexp') && i + 1 < args.length && args[i + 1] === '') {
            args[i + 1] = EMPTY_SENTINEL;
        }
    }
    return args;
}

function determineMode(opts) {
    if (opts.extendedRegexp) return 'E';
    if (opts.fixedStrings) return 'F';
    if (opts.perlRegexp) return 'P';
    return 'G';
}

function shouldColor(color) {
    return color === 'always' || (color === 'auto' && process.stdout.isTTY);
}

function resolvePatternsAndFiles(opts, args) {
    const hasExplicitPatterns = opts.regexp.length > 0 || opts.file.length > 0;

    if (hasExplicitPatterns) {
        return {
            patterns: opts.regexp,
            files: args,
        };
    }

    const [pattern, ...files] = args;

    return {
        patterns: pattern ? [pattern] : [],
        files,
    };
}
