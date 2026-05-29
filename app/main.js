import { getFirstMatch, getMatches, matchPattern } from './matcher.js';
import fs from 'node:fs';

function main() {
  const args = process.argv.slice(2);
  const onlyMatching = args.includes("-o");
  const colorMode = getColorMode(args);
  const shouldColor = colorMode === "always" || (colorMode === "auto" && process.stdout.isTTY);
  const expressionFlagIndex = args.indexOf("-E");
  const pattern = args[expressionFlagIndex + 1];
  const inputLine = fs.readFileSync(0, "utf-8").trim();

  if (expressionFlagIndex === -1) {
    console.log("Expected argument '-E'");
    process.exit(1);
  }

  const lines = inputLine.split(/\r?\n/);

  let hasMatch = false;

  for (const line of lines) {
    if (onlyMatching) {
      const matches = getMatches(line, pattern);

      for (const match of matches) {
        console.log(match);
        hasMatch = true;
      }
    } else if (matchPattern(line, pattern)) {
      if (shouldColor) {
        console.log(highlightFirstMatch(line, pattern));
      } else {
        console.log(line);
      }

      hasMatch = true;
    }
  }

  if (hasMatch) {
    process.exit(0);
  } else {
    process.exit(1);
  }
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

function highlightFirstMatch(line, pattern) {
  const match = getFirstMatch(line, pattern);

  if (!match) {
    return line;
  }

  const matchStart = match.index;
  const matchEnd = matchStart + match.text.length;
  const beforeMatch = line.slice(0, matchStart);
  const afterMatch = line.slice(matchEnd);

  return `${beforeMatch}\x1b[01;31m${match.text}\x1b[m${afterMatch}`;
}

main();
