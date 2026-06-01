import {readFileSync} from "node:fs";

class Flags {

    #mode;
    #onlyMatching;
    #count;
    #shouldColor;
    #patterns;
    #patternFiles;
    #files;

    constructor({
                    mode,
                    patterns = [],
                    patternFiles = [],
                    onlyMatching,
                    count,
                    shouldColor,
                    files = []
                }) {

        this.#mode = mode;
        this.#onlyMatching = onlyMatching ?? false;
        this.#count = count ?? false;
        this.#shouldColor = shouldColor ?? false;
        this.#patternFiles = patternFiles;
        this.#files = files;

        this.#patterns = this.#collectPatterns(patterns, patternFiles);
    }

    #collectPatterns(inlinePatterns, patternFilePaths) {

        console.log(inlinePatterns);
        console.log(patternFilePaths);

        const filePatterns = patternFilePaths.flatMap(file => {
            try {
                const content = readFileSync(file, "utf8");
                return content.split(/\r?\n/).map(p => p.trim()).filter(p => p.length > 0);
            } catch (error) {
                const message = error.code === "ENOENT"
                    ? "No such file or directory"
                    : error.message;
                throw new Error(`${file}: ${message}`);
            }
        });

        return [...inlinePatterns, ...filePatterns];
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

    getFiles() {
        return this.#files;
    }
}

export {Flags};