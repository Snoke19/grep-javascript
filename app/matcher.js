function matchPattern(inputLine, pattern) {
    return new RegExp(pattern).test(inputLine);
}

export { matchPattern };