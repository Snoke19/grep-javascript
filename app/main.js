import { getMatches, matchPattern } from './matcher.js';
import fs from 'node:fs';

function main() {
  const onlyMatching = process.argv[2] === "-o";
  const expressionFlagIndex = onlyMatching ? 3 : 2;
  const pattern = process.argv[expressionFlagIndex + 1];
  const inputLine = fs.readFileSync(0, "utf-8").trim();

  if (process.argv[expressionFlagIndex] !== "-E") {
    console.log(onlyMatching ? "Expected second argument to be '-E'" : "Expected first argument to be '-E'");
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
      console.log(line);
      hasMatch = true;
    }
  }

  if (hasMatch) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

main();
