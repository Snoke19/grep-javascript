import {Matcher} from './matcher.js';
import readline from 'node:readline';
import {Flags} from './settings/flags.js';
import {TerminalArgs} from './settings/terminal_args.js';
import {OutputStrategyFactory} from './strategies/output_strategy.js';
import {readStreamFile} from './readStreamFile.js';
import {handleStreamError} from "./handleStreamError.js";

function main() {
    const terminalArgs = new TerminalArgs();
    const values = terminalArgs.getValues();
    const flags = new Flags(values);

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

    const inputStream = readStreamFile(flags.getFile());
    if (!inputStream) return;

    let streamFailed = false;
    let hasMatch = false;

    inputStream.on("error", (error) => {
        handleStreamError(
            error,
            flags.getFile()?.[0],
            () => {
                streamFailed = true;
                rl.close();
            }
        );
    });

    const rl = readline.createInterface({
        input: inputStream,
        terminal: false,
    });

    rl.on('line', (line) => {
        const isMatch = matcher.match(line);

        if (isMatch) hasMatch = true;

        strategy.processLine(line, matcher, isMatch);
    });

    rl.on('close', () => {
        if (streamFailed) return;

        strategy.onClose();
        process.exitCode = hasMatch ? 0 : 1;
    });
}

main();
