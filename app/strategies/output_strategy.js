class OutputStrategy {
    constructor(flags) {
        this.flags = flags;
    }

    processLine(line, matcher, isMatch) {
        throw new Error("Method 'processLine()' must be implemented.");
    }

    onClose() {
        // Default: do nothing on close
    }
}

class DefaultStrategy extends OutputStrategy {
    processLine(line, matcher, isMatch) {
        if (!isMatch) return;

        if (this.flags.getShouldColor()) {
            console.log(matcher.highlight(line));
        } else {
            console.log(line);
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
    processLine(line, matcher, isMatch) {
        if (!isMatch) return;

        const matches = matcher.getMatches(line);
        for (const match of matches) {
            if (this.flags.getShouldColor()) {
                console.log(matcher.highlight(match));
            } else {
                console.log(match);
            }
        }
    }
}

class OutputStrategyFactory {
    static getStrategy(flags) {
        const isCount = flags.getCount();
        const isOnlyMatching = flags.getOnlyMatching();

        // Per GNU grep spec: -c always takes priority — it suppresses normal
        // output and prints a count of matching lines, even when combined with -o.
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
