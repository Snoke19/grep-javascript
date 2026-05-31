import * as process from "node:process";

class Flags {

    #values;

    #mode;
    #onlyMatching;
    #count;
    #color;
    #shouldColor;
    #file;
    #patterns;

    constructor(values) {
        this.#values = values;

        this.#mode = this.#_determineMode();
        this.#onlyMatching = this.#values.o || false;
        this.#count = this.#values.c || false;
        this.#color = this.#values.color || 'never';
        this.#shouldColor = this.#color === "always" || (this.#color === "auto" && process.stdout.isTTY);
        this.#file = this.#values.f;

        this.#patterns = this.#_collectEPatterns();
    }

    #_collectEPatterns() {
        const eFlagPatterns = Array.isArray(this.#values.e) ? this.#values.e : (this.#values.e ? [this.#values.e] : []);
        return [...eFlagPatterns];
    }

    #_determineMode() {
        if (this.#values.E) return 'E';
        if (this.#values.F) return 'F';
        if (this.#values.P) return 'P';
        if (this.#values.G) return 'G';
        return 'G'; // default
    }

    getMode() {
        return this.#mode;
    }

    getOnlyMatching() {
        return this.#onlyMatching;
    }

    getCount() {
        return this.#count;
    }

    getShouldColor() {
        return this.#shouldColor;
    }

    getPatterns() {
        return this.#patterns;
    }

    getFile() {
        return this.#file;
    }
}

export {Flags};