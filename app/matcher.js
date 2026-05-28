function matchPattern(inputLine, pattern) {
    const reg = new RegExp(pattern);
    return reg.test(inputLine);
}

export { matchPattern };