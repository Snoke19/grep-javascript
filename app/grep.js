import {Matcher} from './match/matcher.js';
import readline from 'node:readline';
import {Flags} from './settings/flags.js';
import {OutputStrategyFactory} from './strategies/output_strategy.js';
import {readStreamFile} from './streaming/readStreamFile.js';
import {handleStreamError} from "./streaming/handleStreamError.js";

export async function main(options) {

    let flags;
    try {
        flags = new Flags(options);
    } catch (error) {
        console.error(`${error.message}`);
        process.exitCode = 2;
        return;
    }

    if (flags.getPatterns().length === 0) {
        console.error("Expected a pattern");
        process.exitCode = 1;
        return;
    }

    let matcher;
    try {
        matcher = new Matcher(flags);
    } catch (error) {
        console.error(`grep: invalid pattern: ${error.message}`);
        process.exitCode = 2;
        return;
    }

    const strategy = OutputStrategyFactory.getStrategy(flags);
    let hasMatch = false;
    let hadError = false;
    const files = flags.getFiles().length ? flags.getFiles() : [null];
    const showFileName = files.length > 1;

    for (const fileName of files) {
        const inputStream = readStreamFile(fileName);

        if (!inputStream) {
            hadError = true;
            continue;
        }

        const result = await processInput(inputStream, matcher, strategy, {
            fileName,
            showFileName,
        });

        strategy.onFileClose?.({
            fileName,
            showFileName,
        });

        hasMatch ||= result.hasMatch;
        hadError ||= result.hadError;
    }

    strategy.onClose();

    if (hadError) {
        process.exitCode = 2;
    } else {
        process.exitCode = hasMatch ? 0 : 1;
    }
}

function processInput(inputStream, matcher, strategy, context) {
    return new Promise((resolve) => {
        let hasMatch = false;
        let hadError = false;

        const rl = readline.createInterface({
            input: inputStream,
            terminal: false,
        });

        inputStream.on("error", (error) => {
            handleStreamError(error, context.fileName, () => {
                hadError = true;
                rl.close();
            });
        });

        rl.on('line', (line) => {
            const isPatternMatch = matcher.match(line);

            const isMatch = matcher.invertMatch ? !isPatternMatch : isPatternMatch;

            if (isMatch) hasMatch = true;

            strategy.processLine(line, matcher, isMatch, context);
        });

        rl.on('close', () => {
            resolve({hasMatch, hadError});
        });
    });
}
