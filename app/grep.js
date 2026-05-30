import { Matcher } from './matcher.js';
import readline from 'node:readline';
import { parseArgs } from 'node:util';
import { Flags } from './flags.js';

function main() {
  const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    options: {
      E: { type: 'boolean' },
      F: { type: 'boolean' },
      G: { type: 'boolean' },
      P: { type: 'boolean' },
      o: { type: 'boolean' },
      c: { type: 'boolean' },
      color: { type: 'string', default: 'never' }
    },
    allowPositionals: true
  });

  const pattern = positionals[0];

  if (!pattern) {
    console.error("Expected a pattern");
    process.exitCode = 1;
    return;
  }

  const flags = new Flags(values, pattern);
  const matcher = new Matcher(flags);

  let hasMatch = false;
  let matchCount = 0;

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: false
  });

  rl.on('line', (line) => {
    const matched = matcher.match(line);

    if (matched) {
      hasMatch = true;
      matchCount++;
    }

    if (flags.getCount() && !flags.getOnlyMatching()) {
      return;
    }

    if (flags.getOnlyMatching()) {
      const matches = matcher.getMatches(line);
      if (matches.length > 0) {
        if (flags.getCount()) {
          console.log(matches.length);
        } else {
          for (const match of matches) {
            if (flags.getShouldColor()) {
              console.log(matcher.highlight(match));
            } else {
              console.log(match);
            }
          }
        }
      }
    } else if (matched) {
      if (flags.getShouldColor()) {
        console.log(matcher.highlight(line));
      } else {
        console.log(line);
      }
    }
  });

  rl.on('close', () => {
    if (flags.getCount() && !flags.getOnlyMatching()) {
      console.log(matchCount);
    }
    process.exitCode = hasMatch ? 0 : 1;
  });
}

main();
