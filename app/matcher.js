function escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function transpileBRE(string) {
    let result = '';
    let i = 0;
    while (i < string.length) {
        if (string[i] === '\\' && i + 1 < string.length) {
            const nextChar = string[i + 1];
            if ('+?|(){}'.includes(nextChar)) {
                result += nextChar;
            } else {
                result += '\\' + nextChar;
            }
            i += 2;
        } else {
            const char = string[i];
            if ('+?|(){}'.includes(char)) {
                result += '\\' + char;
            } else {
                result += char;
            }
            i++;
        }
    }
    return result;
}

function getPatternRegex(pattern, mode = 'E', flags = "") {
    let finalPattern = pattern;
    if (mode === 'F') {
        finalPattern = escapeRegExp(pattern);
    } else if (mode === 'G') {
        finalPattern = transpileBRE(pattern);
    }
    return new RegExp(finalPattern, flags);
}

function matchPattern(inputLine, pattern, mode = 'E') {
    try {
        const reg = getPatternRegex(pattern, mode);
        return reg.test(inputLine);
    } catch {
        return false;
    }
}

function getMatches(inputLine, pattern, mode = 'E') {
    try {
        const reg = getPatternRegex(pattern, mode, "g");
        return inputLine.match(reg) ?? [];
    } catch {
        return [];
    }
}

function getMatchesWithIndexes(inputLine, pattern, mode = 'E') {
    try {
        const reg = getPatternRegex(pattern, mode, "g");
        return Array.from(inputLine.matchAll(reg), (match) => ({
            text: match[0],
            index: match.index,
        }));
    } catch {
        return [];
    }
}

function getFirstMatch(inputLine, pattern, mode = 'E') {
    try {
        const reg = getPatternRegex(pattern, mode);
        const match = reg.exec(inputLine);

        if (!match) {
            return null;
        }

        return {
            text: match[0],
            index: match.index,
        };
    } catch {
        return null;
    }
}

export { getFirstMatch, getMatches, getMatchesWithIndexes, matchPattern };
