import { getMatches, getMatchesWithIndexes, matchPattern } from './matcher.js';
import readline from 'node:readline';
import { parseArgs } from 'node:util';

function main() {

  const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    options: {
      E: { type: 'string' },
      o: { type: 'boolean' },
      color: { type: 'string', default: 'never' }
    },
    allowPositionals: true
  })

  const pattern = values.E;
  const onlyMatching = values.o;
  const colorArg = values.color;

  const args = process.argv.slice(2);

  const shouldColor = colorArg === "always" || (colorArg === "auto" && process.stdout.isTTY);
  const expressionFlagIndex = args.indexOf("-E");

  if (expressionFlagIndex === -1) {
    console.error("Expected argument '-E'");
    process.exitCode = 1;
    return;
  }

  let hasMatch = false;
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: false
  });

  rl.on('line', (line) => {
    if (onlyMatching) {
      if (showOnlyMatching(line, pattern, shouldColor)) {
        hasMatch = true;
      }
    } else if (matchPattern(line, pattern)) {
      if (shouldColor) {
        console.log(highlightMatches(line, pattern));
      } else {
        console.log(line);
      }

      hasMatch = true;
    }
  });

  rl.on('close', () => {
    process.exitCode = hasMatch ? 0 : 1;
  });
}

function showOnlyMatching(line, pattern, shouldColor = false) {
  const matches = getMatches(line, pattern);
  let lineMatched = false;

  for (let match of matches) {
    lineMatched = true;

    if (shouldColor) {
      match = highlightMatches(match, pattern);
    }

    console.log(match);
  }

  return lineMatched;
}

function highlightMatches(line, pattern) {
  const matches = getMatchesWithIndexes(line, pattern);

  if (matches.length === 0) {
    return line;
  }

  let highlightedLine = "";
  let currentIndex = 0;

  for (const match of matches) {
    const matchStart = match.index;
    const matchEnd = matchStart + match.text.length;

    highlightedLine += line.slice(currentIndex, matchStart);
    highlightedLine += `\x1b[01;31m${match.text}\x1b[m`;
    currentIndex = matchEnd;
  }

  return highlightedLine + line.slice(currentIndex);
}

main();
