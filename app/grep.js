import readline from 'node:readline';

import {Matcher} from './match/matcher.js';
import {Flags} from './settings/flags.js';
import {OutputStrategyFactory} from './strategies/output_strategy.js';
import {readStreamFile} from './streaming/readStreamFile.js';
import {handleStreamError} from './streaming/handleStreamError.js';

export async function main(options) {
    const flags = createFlags(options);
    if (!flags) return;

    if (flags.getPatterns().length === 0) {
        console.error('Expected a pattern');
        process.exitCode = 1;
        return;
    }

    const matcher = createMatcher(flags);
    if (!matcher) return;

    const strategy = OutputStrategyFactory.getStrategy(flags);
    const files = flags.getFiles();

    const result = files.length > 0
        ? await processFiles(files, matcher, strategy)
        : await processStdin(matcher, strategy);

    strategy.onClose();

    process.exitCode = result.hadError
        ? 2
        : flags.getFilesWithMatches() ? (result.anyFileHadMatch ? 0 : 1)
            : flags.getFilesWithoutMatch() ? (result.anyFileHadNoMatch ? 0 : 1)
                : result.hasMatch ? 0 : 1;
}

function createFlags(options) {
    try {
        return new Flags(options);
    } catch (error) {
        console.error(error.message);
        process.exitCode = 2;
        return null;
    }
}

function createMatcher(flags) {
    try {
        return new Matcher(flags);
    } catch (error) {
        console.error(`grep: invalid pattern: ${error.message}`);
        process.exitCode = 2;
        return null;
    }
}

async function processFiles(files, matcher, strategy) {
    let hasMatch = false;
    let hadError = false;
    let anyFileHadMatch = false;
    let anyFileHadNoMatch = false;

    const showFileName = files.length > 1;

    for (const fileName of files) {
        const inputStream = readStreamFile(fileName);

        if (!inputStream) {
            hadError = true;
            continue;
        }

        const context = {
            fileName,
            showFileName,
        };

        const result = await processInput(inputStream, matcher, strategy, context);
        strategy.onFileProcessed?.(context);
        strategy.onFileClose?.(context);

        hasMatch ||= result.hasMatch;
        hadError ||= result.hadError;

        if (result.hasMatch) {
            anyFileHadMatch = true;
        } else {
            anyFileHadNoMatch = true;
        }
    }

    return {
        hasMatch,
        hadError,
        anyFileHadMatch,
        anyFileHadNoMatch,
    };
}

function processStdin(matcher, strategy) {
    return processInput(
        process.stdin,
        matcher,
        strategy,
        {
            fileName: null,
            showFileName: false,
        }
    );
}

function processInput(inputStream, matcher, strategy, context) {
    return new Promise((resolve) => {
        let hasMatch = false;
        let hadError = false;

        const rl = readline.createInterface({
            input: inputStream,
            terminal: false,
        });

        inputStream.on('error', (error) => {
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
