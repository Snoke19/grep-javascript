function matchPattern(inputLine, pattern) {
    const reg = new RegExp(pattern);
    return reg.test(inputLine);
}

function getMatches(inputLine, pattern) {
    const reg = new RegExp(pattern, "g");
    return inputLine.match(reg) ?? [];
}

function getMatchesWithIndexes(inputLine, pattern) {
    const reg = new RegExp(pattern, "g");
    return Array.from(inputLine.matchAll(reg), (match) => ({
        text: match[0],
        index: match.index,
    }));
}

function getFirstMatch(inputLine, pattern) {
    const reg = new RegExp(pattern);
    const match = reg.exec(inputLine);

    if (!match) {
        return null;
    }

    return {
        text: match[0],
        index: match.index,
    };
}

export { getFirstMatch, getMatches, getMatchesWithIndexes, matchPattern };
