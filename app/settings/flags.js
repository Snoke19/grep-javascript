class Flags {
	constructor(values, pattern) {
		this.mode = this._determineMode(values);
		this.onlyMatching = values.o || false;
		this.count = values.c || false;
		this.color = values.color || 'never';
		this.pattern = pattern;
		this.shouldColor = this.color === "always" || (this.color === "auto" && process.stdout.isTTY);
	}

	_determineMode(values) {
		if (values.E) return 'E';
		if (values.F) return 'F';
		if (values.P) return 'P';
		if (values.G) return 'G';
		return 'G'; // default
	}

	getMode() { return this.mode; }
	getOnlyMatching() { return this.onlyMatching; }
	getCount() { return this.count; }
	getShouldColor() { return this.shouldColor; }
	getPattern() { return this.pattern; }
}

export { Flags };