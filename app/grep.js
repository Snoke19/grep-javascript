import { getMatches, getMatchesWithIndexes, matchPattern } from './matcher.js';
import readline from 'node:readline';
import { parseArgs } from 'node:util';

function main() {

  const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    options: {
      E: { type: 'boolean' },
      F: { type: 'boolean' },
      G: { type: 'boolean' },
      P: { type: 'boolean' },
      o: { type: 'boolean' },
      color: { type: 'string', default: 'never' }
    },
    allowPositionals: true
  })

  const onlyMatching = values.o;
  const colorArg = values.color;

  const shouldColor = colorArg === "always" || (colorArg === "auto" && process.stdout.isTTY);

  let mode = 'G';
  if (values.E) mode = 'E';
  if (values.F) mode = 'F';
  if (values.P) mode = 'P';
  if (values.G) mode = 'G';

  const pattern = positionals[0];

  if (!pattern) {
    console.error("Expected a pattern");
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
      if (showOnlyMatching(line, pattern, mode, shouldColor)) {
        hasMatch = true;
      }
    } else if (matchPattern(line, pattern, mode)) {
      if (shouldColor) {
        console.log(highlightMatches(line, pattern, mode));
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

function showOnlyMatching(line, pattern, mode, shouldColor = false) {
  const matches = getMatches(line, pattern, mode);
  let lineMatched = false;

  for (let match of matches) {
    lineMatched = true;

    if (shouldColor) {
      match = highlightMatches(match, pattern, mode);
    }

    console.log(match);
  }

  return lineMatched;
}

function highlightMatches(line, pattern, mode) {
  const matches = getMatchesWithIndexes(line, pattern, mode);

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
