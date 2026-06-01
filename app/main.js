import {Command} from "commander";
import {main} from "./grep.js";

const program = new Command();

const opts = program
    .name('grep')
    .description('search for patterns in files')
    .version('1.0.0')
    .option('-E, --extended-regexp', 'PATTERNS are extended regular expressions')
    .option('-F, --fixed-strings', 'PATTERNS are fixed strings')
    .option('-G, --basic-regexp', 'PATTERNS are basic regular expressions (default)')
    .option('-P, --perl-regexp', 'PATTERNS are Perl-compatible regular expressions')
    .option('-e, --regexp <pattern>', 'specify pattern (can be used multiple times)', collect, [])
    .option('-f, --file <file>', 'read patterns from file (can be used multiple times)', collect, [])
    .option('-o, --only-matching', 'show only matching parts')
    .option('-c, --count', 'print only count of matching lines')
    .option('--color <when>', 'use markers to highlight matching strings', 'never')
    .argument('[files...]', 'files to search')
    .parse()
    .opts();

main({
    mode: determineMode(opts),
    patterns: opts.regexp,
    patternFiles: opts.file,
    onlyMatching: opts.onlyMatching,
    count: opts.count,
    shouldColor: shouldColor(opts.color),
    files: program.args,
});

function collect(value, previous) {
    return previous.concat([value]);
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