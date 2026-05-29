import { matchPattern } from './matcher.js';
import fs from 'node:fs';

function main() {
  const pattern = process.argv[3];
  const inputLine = fs.readFileSync(0, "utf-8").trim();

  if (process.argv[2] !== "-E") {
    console.log("Expected first argument to be '-E'");
    process.exit(1);
  }

  const lines = inputLine.split(/\r?\n/);

  let hasMatch = false;

  for (const line of lines) {
    if (matchPattern(line, pattern)) {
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