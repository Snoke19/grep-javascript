function matchPattern(inputLine, pattern) {
    if (pattern === String.raw`\d`) {
        return /\d/.test(inputLine);

    } else if (pattern === String.raw`\w`) {
        return /\w/.test(inputLine);

    } else if (pattern.length === 1) {
        return inputLine.includes(pattern);

    } else {
        throw new Error(`Unhandled pattern ${pattern}`);
    }
}

export { matchPattern };