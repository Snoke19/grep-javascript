export class Matcher {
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

        this.ignoreCase = typeof flagsOrOptions.getIgnoreCase === 'function'
            ? flagsOrOptions.getIgnoreCase()
            : (flagsOrOptions.ignoreCase || false);

        this.invertMatch = typeof flagsOrOptions.getInvertMatch === 'function'
            ? flagsOrOptions.getInvertMatch()
            : (flagsOrOptions.invertMatch || false);

        this.wordRegexp = flagsOrOptions.getWordRegexp();

        this.lineRegexp = flagsOrOptions.getLineRegexp();

        this.regex = this._buildRegex();
    }

    _buildRegex(global = false) {
        this._validatePatterns();
        const flags = `${global ? 'g' : ''}${this.ignoreCase ? 'i' : ''}`;

        const processedPatterns = this.patterns.map(pat => {
            if (this.mode === 'F') {
                return this._escapeRegExp(pat);
            } else if (this.mode === 'G') {
                return this._transpileBRE(pat);
            }
            return pat;
        });

        let finalPattern = `(?:${processedPatterns.join('|')})`;

        if (this.wordRegexp && this.lineRegexp) {
            finalPattern = `^(?<=^|\\W)${finalPattern}(?=\\W|$)$`;
        } else if (this.wordRegexp) {
            finalPattern = `(?<=^|\\W)${finalPattern}(?=\\W|$)`;
        } else if (this.lineRegexp) {
            finalPattern = `^${finalPattern}$`;
        }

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
            } else if (string[i] === '\\' && i + 1 === string.length) {
                result += '\\\\';
                i++;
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
        if (!this.shouldColor) {
            return line;
        }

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
