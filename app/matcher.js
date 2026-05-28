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

export { matchPattern };