class OutputStrategy {
    constructor(flags) {
        this.flags = flags;
    }

    formatOutput(text, context = {}) {
        return context.showFileName ? `${context.fileName}:${text.trim()}` : text;
    }

    processLine(line, matcher, isMatch) {
        throw new Error("Method 'processLine()' must be implemented.");
    }

    onClose() {
        // Default: do nothing on close
    }
}

class DefaultStrategy extends OutputStrategy {
    processLine(line, matcher, isMatch, context = {}) {
        if (!isMatch) return;

        if (this.flags.getShouldColor()) {
            console.log(this.formatOutput(matcher.highlight(line), context));
        } else {
            console.log(this.formatOutput(line, context));
        }
    }
}

class CountStrategy extends OutputStrategy {
    constructor(flags) {
        super(flags);
        this.matchCount = 0;
    }

    processLine(line, matcher, isMatch) {
        if (isMatch) {
            this.matchCount++;
        }
    }

    onClose() {
        console.log(this.matchCount);
    }
}

class OnlyMatchingStrategy extends OutputStrategy {
    processLine(line, matcher, isMatch, context = {}) {
        if (!isMatch) return;

        const matches = matcher.getMatches(line);
        for (const match of matches) {
            if (this.flags.getShouldColor()) {
                console.log(this.formatOutput(matcher.highlight(match), context));
            } else {
                console.log(this.formatOutput(match, context));
            }
        }
    }
}

class OutputStrategyFactory {
    static getStrategy(flags) {
        const isCount = flags.getCount();
        const isOnlyMatching = flags.getOnlyMatching();

        if (isCount) {
            return new CountStrategy(flags);
        }

        if (isOnlyMatching) {
            return new OnlyMatchingStrategy(flags);
        }

        return new DefaultStrategy(flags);
    }
}

export {OutputStrategyFactory};
