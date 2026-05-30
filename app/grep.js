import { getMatches, getMatchesWithIndexes, matchPattern } from './matcher.js';
import readline from 'node:readline';

function main() {
  const args = process.argv.slice(2);
  const onlyMatching = args.includes("-o");
  const colorMode = getColorMode(args);
  const shouldColor = colorMode === "always" || (colorMode === "auto" && process.stdout.isTTY);
  const expressionFlagIndex = args.indexOf("-E");
  const pattern = args[expressionFlagIndex + 1];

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

function getColorMode(args) {
  const colorArg = args.find((arg) => arg.startsWith("--color="));

  if (!colorArg) {
    return "never";
  }

  const colorMode = colorArg.slice("--color=".length);
  const supportedModes = ["always", "auto", "never"];

  if (!supportedModes.includes(colorMode)) {
    console.log("Expected --color to be 'always', 'auto', or 'never'");
    process.exit(1);
  }

  return colorMode;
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
