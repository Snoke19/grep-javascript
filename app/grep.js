import {Matcher} from './matcher.js';
import readline from 'node:readline';
import {Flags} from './settings/flags.js';
import {TerminalArgs} from './settings/terminalArgs.js';
import {OutputStrategyFactory} from './strategies/output_strategy.js';
import {readStreamFile} from './readStreamFile.js';
import {handleStreamError} from "./handleStreamError.js";

async function main() {
    const terminalArgs = new TerminalArgs();
    const values = terminalArgs.getValues();
    const positionals = terminalArgs.getPositionals();

    let flags;
    try {
        flags = new Flags(values);
    } catch (error) {
        console.error(`grep: ${error.message}`);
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
    const files = positionals.length ? positionals : [null];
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

        hasMatch ||= result.hasMatch;
        hadError ||= result.hadError;
    }

    if (!hadError) {
        strategy.onClose();
        process.exitCode = hasMatch ? 0 : 1;
    } else {
        process.exitCode = 2;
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
            const isMatch = matcher.match(line);

            if (isMatch) hasMatch = true;

            strategy.processLine(line, matcher, isMatch, context);
        });

        rl.on('close', () => {
            resolve({hasMatch, hadError});
        });
    });
}

main();
