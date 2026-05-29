function matchPattern(inputLine, pattern) {
    const reg = new RegExp(pattern);
    return reg.test(inputLine);
}

function getMatches(inputLine, pattern) {
    const reg = new RegExp(pattern, "g");
    return inputLine.match(reg) ?? [];
}

export { getMatches, matchPattern };
