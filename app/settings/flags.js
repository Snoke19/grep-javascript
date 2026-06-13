import {readFileSync} from "node:fs";

class Flags {

    #mode;
    #ignoreCase;
    #invertMatch;
    #onlyMatching;
    #wordRegexp;
    #lineRegexp;
    #count;
    #shouldColor;
    #filesWithoutMatch;
    #filesWithMatches;
    #patterns;
    #patternFiles;
    #files;

    constructor({
                    mode,
                    patterns = [],
                    patternFiles = [],
                    ignoreCase = false,
                    invertMatch,
                    onlyMatching,
                    wordRegexp,
                    lineRegexp,
                    count,
                    shouldColor,
                    filesWithoutMatch,
                    filesWithMatches,
                    files = []
                }) {

        this.#mode = mode;

        this.#ignoreCase = ignoreCase;
        this.#invertMatch = invertMatch;
        this.#onlyMatching = onlyMatching ?? false;
        this.#count = count ?? false;
        this.#shouldColor = shouldColor ?? false;

        this.#filesWithoutMatch = filesWithoutMatch;
        this.#filesWithMatches = filesWithMatches;

        this.#wordRegexp = wordRegexp;
        this.#lineRegexp = lineRegexp ?? false;

        const validatedPatterns = Array.isArray(patterns)
            ? patterns
            : (typeof patterns === 'string' ? [patterns] : []);

        const validatedPatternFiles = Array.isArray(patternFiles)
            ? patternFiles
            : (typeof patternFiles === 'string' ? [patternFiles] : []);

        const validatedFiles = Array.isArray(files)
            ? files
            : (typeof files === 'string' ? [files] : []);

        this.#patternFiles = validatedPatternFiles;
        this.#files = validatedFiles;
        this.#patterns = this.#collectPatterns(validatedPatterns, validatedPatternFiles);
    }

    #collectPatterns(inlinePatterns, patternFilePaths) {
        const filePatterns = patternFilePaths.flatMap(file => {
            let buffer;
            try {
                buffer = readFileSync(file, {encoding: "utf8"});
            } catch (error) {
                const message = error.code === "ENOENT"
                    ? `grep: ${file}: No such file or directory`
                    : `grep: ${file}: ${error.message}`;
                throw new Error(message);
            }

            const isBinary = buffer.substring(0, 512).includes(0);

            const content = buffer.toString();

            if (isBinary) {
                throw new Error(`grep: ${file}: binary file matches`);
            }

            return content.split(/\r?\n/)
                .map(p => p.trim())
                .filter(p => p.length > 0);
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

    getIgnoreCase() {
        return this.#ignoreCase;
    }

    getInvertMatch() {
        return this.#invertMatch;
    }

    getWordRegexp() {
        return this.#wordRegexp;
    }

    getLineRegexp() {
        return this.#lineRegexp;
    }


    getFilesWithoutMatch() {
        return this.#filesWithoutMatch;
    }

    getFilesWithMatches() {
        return this.#filesWithMatches;
    }
}

export {Flags};