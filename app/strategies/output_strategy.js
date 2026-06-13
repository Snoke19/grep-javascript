class OutputStrategy {
    constructor(flags) {
        this.flags = flags;
    }

    formatOutput(text, context = {}) {
        return context.showFileName ? `${context.fileName}:${text}` : text;
    }

    processLine(line, matcher, isMatch, context) {
        throw new Error("Method 'processLine()' must be implemented.");
    }

    onClose() {
        // Default: do nothing on close
    }

    onFileClose(context) {
        // Default: do nothing on file close
    }
}

class DefaultStrategy extends OutputStrategy {
    processLine(line, matcher, isMatch, context = {}) {
        if (!isMatch) return;

        const output = this.flags.getShouldColor()
            ? this.formatOutput(matcher.highlight(line), context)
            : this.formatOutput(line, context);

        process.stdout.write(output + '\n');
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

    onFileClose(context = {}) {
        const output = this.formatOutput(this.matchCount.toString(), context);
        process.stdout.write(output + '\n');
        this.matchCount = 0;
    }
}

class OnlyMatchingStrategy extends OutputStrategy {
    processLine(line, matcher, isMatch, context = {}) {
        if (!isMatch) return;

        const matches = matcher.getMatches(line);
        for (const match of matches) {
            const output = this.flags.getShouldColor()
                ? this.formatOutput(matcher.highlight(match), context)
                : this.formatOutput(match, context);

            process.stdout.write(output + '\n');
        }
    }
}

class FilesWithMatchesStrategy extends OutputStrategy {
    constructor(flags) {
        super(flags);
        this.hasMatch = false;
    }

    processLine(line, matcher, isMatch, context) {
        if (isMatch && !this.hasMatch) {
            this.hasMatch = true;
        }
    }

    onFileProcessed(context = {}) {
        if (this.hasMatch) {
            process.stdout.write(`${context.fileName}\n`);
        }

        this.hasMatch = false;
    }
}

class FilesWithoutMatchStrategy extends OutputStrategy {
    constructor(flags) {
        super(flags);
        this.hasMatch = false;
    }

    processLine(line, matcher, isMatch) {
        if (isMatch) {
            this.hasMatch = true;
        }
    }

    onFileProcessed(context = {}) {
        if (!this.hasMatch) {
            process.stdout.write(`${context.fileName}\n`);
        }

        this.hasMatch = false;
    }
}

class OutputStrategyFactory {
    static getStrategy(flags) {
        if (flags.getFilesWithMatches()) {
            return new FilesWithMatchesStrategy(flags);
        }

        if (flags.getFilesWithoutMatch()) {
            return new FilesWithoutMatchStrategy(flags);
        }

        if (flags.getCount()) {
            return new CountStrategy(flags);
        }

        if (flags.getOnlyMatching()) {
            return new OnlyMatchingStrategy(flags);
        }

        return new DefaultStrategy(flags);
    }
}

export {OutputStrategyFactory};
