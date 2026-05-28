function matchPattern(inputLine, pattern) {
  if (pattern.length === 1) {
    return inputLine.includes(pattern);

  } else if (pattern === String.raw`\d`) {
    return [...inputLine].some(char => char >= '0' && char <= '9');

  } else if (pattern === String.raw`\w`) {
    return [...inputLine].some(char => (char >= 'a' && char <= 'z') || (char >= 'A' && char <= 'Z') || char === '_');

  } else {
    throw new Error(`Unhandled pattern ${pattern}`);
  }
}

module.exports = { matchPattern };

function main() {
  const pattern = process.argv[3];
  const inputLine = require("node:fs").readFileSync(0, "utf-8").trim();

  if (process.argv[2] !== "-E") {
    console.log("Expected first argument to be '-E'");
    process.exit(1);
  }

  if (matchPattern(inputLine, pattern)) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
