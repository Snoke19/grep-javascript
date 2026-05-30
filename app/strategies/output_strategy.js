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

class OnlyMatchingCountStrategy extends OutputStrategy {
  processLine(line, matcher, isMatch) {
    if (!isMatch) return;

    const matches = matcher.getMatches(line);
    if (matches.length > 0) {
      console.log(matches.length);
    }
  }
}

class OutputStrategyFactory {
  static getStrategy(flags) {
    const isCount = flags.getCount();
    const isOnlyMatching = flags.getOnlyMatching();

    if (isCount && isOnlyMatching) {
      return new OnlyMatchingCountStrategy(flags);
    }

    if (isCount) {
      return new CountStrategy(flags);
    }

    if (isOnlyMatching) {
      return new OnlyMatchingStrategy(flags);
    }

    return new DefaultStrategy(flags);
  }
}

export { OutputStrategyFactory };
