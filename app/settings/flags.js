import * as process from "node:process";
import {readFileSync} from "node:fs";

class Flags {

    #values;

    #mode;
    #onlyMatching;
    #count;
    #color;
    #shouldColor;
    #patternFiles;
    #patterns;

    constructor(values) {
        this.#values = values;

        this.#mode = this.#_determineMode();
        this.#onlyMatching = this.#values.o || false;
        this.#count = this.#values.c || false;
        this.#color = this.#values.color || 'never';
        this.#shouldColor = this.#color === "always" || (this.#color === "auto" && process.stdout.isTTY);
        this.#patternFiles = this.#values.f;

        this.#patterns = this.#_collectPatterns();
    }

    #_collectPatterns() {
        const eFlagPatterns = Array.isArray(this.#values.e) ? this.#values.e : (this.#values.e ? [this.#values.e] : []);
        const fFlagPatterns = this.#_collectPatternFilePatterns();

        return [...eFlagPatterns, ...fFlagPatterns];
    }

    #_collectPatternFilePatterns() {
        const patternFiles = Array.isArray(this.#patternFiles)
            ? this.#patternFiles
            : (this.#patternFiles ? [this.#patternFiles] : []);

        return patternFiles.flatMap((patternFile) => {
            try {
                return readFileSync(patternFile, "utf8").split(/\r?\n/).filter((pattern) => pattern.length > 0);
            } catch (error) {
                const message = error.code === "ENOENT" ? "No such file or directory" : error.message;
                throw new Error(`${patternFile}: ${message}`);
            }
        });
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

    getPatternFiles() {
        return this.#patternFiles;
    }
}

export {Flags};