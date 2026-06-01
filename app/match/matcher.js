class Matcher {
    static MAX_PATTERN_LENGTH = 10_000;

    constructor(flagsOrOptions) {
        this.patterns = typeof flagsOrOptions.getPatterns === 'function'
            ? flagsOrOptions.getPatterns()
            : (Array.isArray(flagsOrOptions.pattern) ? flagsOrOptions.pattern : [flagsOrOptions.pattern || '']);

        this.mode = typeof flagsOrOptions.getMode === 'function'
            ? flagsOrOptions.getMode()
            : (flagsOrOptions.mode || 'E');

        this.shouldColor = typeof flagsOrOptions.getShouldColor === 'function'
            ? flagsOrOptions.getShouldColor()
            : (flagsOrOptions.shouldColor || false);

        this.regex = this._buildRegex();
    }

    _buildRegex(global = false) {
        this._validatePatterns();
        const flags = global ? 'g' : '';

        const processedPatterns = this.patterns.map(pat => {
            if (this.mode === 'F') {
                return this._escapeRegExp(pat);
            } else if (this.mode === 'G') {
                return this._transpileBRE(pat);
            }
            return pat;
        });

        const finalPattern = `(?:${processedPatterns.join('|')})`;

        return new RegExp(finalPattern, flags);
    }

    _validatePatterns() {
        for (const pattern of this.patterns) {
            if (typeof pattern !== 'string') {
                throw new Error('pattern must be a string');
            }

            if (pattern.length > Matcher.MAX_PATTERN_LENGTH) {
                throw new Error(`pattern is too long; max is ${Matcher.MAX_PATTERN_LENGTH} characters`);
            }
        }
    }

    _escapeRegExp(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    _transpileBRE(string) {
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

    match(inputLine) {
        try {
            return this.regex.test(inputLine);
        } catch {
            return false;
        }
    }

    getMatches(inputLine) {
        try {
            const globalRegex = this._buildRegex(true);
            return this._collectMatches(inputLine, globalRegex).map(match => match.text);
        } catch {
            return [];
        }
    }

    getMatchesWithIndexes(inputLine) {
        try {
            const globalRegex = this._buildRegex(true);
            return this._collectMatches(inputLine, globalRegex);
        } catch {
            return [];
        }
    }

    _collectMatches(inputLine, globalRegex) {
        const matches = [];
        let match;

        while ((match = globalRegex.exec(inputLine)) !== null) {
            matches.push({
                text: match[0],
                index: match.index,
            });

            if (match[0].length === 0) {
                globalRegex.lastIndex++;
            }
        }

        return matches;
    }

    getFirstMatch(inputLine) {
        try {
            const match = this.regex.exec(inputLine);
            if (!match) return null;
            return {
                text: match[0],
                index: match.index,
            };
        } catch {
            return null;
        }
    }

    highlight(line) {
        const matches = this.getMatchesWithIndexes(line);

        if (matches.length === 0) {
            return line;
        }

        let highlightedLine = "";
        let currentIndex = 0;

        for (const match of matches) {
            const matchStart = match.index;
            const matchEnd = matchStart + match.text.length;

            highlightedLine += line.slice(currentIndex, matchStart);
            highlightedLine += `\x1b[01;31m${match.text}\x1b[m`;
            currentIndex = matchEnd;
        }

        return highlightedLine + line.slice(currentIndex);
    }
}

function matchPattern(inputLine, pattern, mode = 'E') {
    const matcher = new Matcher({pattern, mode});
    return matcher.match(inputLine);
}

function getMatches(inputLine, pattern, mode = 'E') {
    const matcher = new Matcher({pattern, mode});
    return matcher.getMatches(inputLine);
}

function getMatchesWithIndexes(inputLine, pattern, mode = 'E') {
    const matcher = new Matcher({pattern, mode});
    return matcher.getMatchesWithIndexes(inputLine);
}

function getFirstMatch(inputLine, pattern, mode = 'E') {
    const matcher = new Matcher({pattern, mode});
    return matcher.getFirstMatch(inputLine);
}

export {Matcher, getFirstMatch, getMatches, getMatchesWithIndexes, matchPattern};
