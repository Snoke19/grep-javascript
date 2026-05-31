import {Matcher} from './matcher.js';
import readline from 'node:readline';
import {Flags} from './settings/flags.js';
import {TerminalArgs} from './settings/terminal_args.js';
import {OutputStrategyFactory} from './strategies/output_strategy.js';
import path from 'node:path';
import {createReadStream, statSync} from 'node:fs';

function main() {
    const terminalArgs = new TerminalArgs();
    const values = terminalArgs.getValues();
    const positionals = terminalArgs.getPositionals();

    const file = positionals[0];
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

    let hasMatch = false;
    let inputStream = process.stdin;
    let streamFailed = false;

    if (flags.getFile()) {
        const absolutePath = path.resolve(process.cwd(), flags.getFile()[0]);

        try {
            const stats = statSync(absolutePath);
            if (!stats.isFile()) {
                console.error(`grep: ${flags.getFile()[0]}: Is not a file`);
                process.exitCode = 2;
                return;
            }
        } catch (error) {
            const message = error.code === 'ENOENT' ? 'No such file or directory' : error.message;
            console.error(`grep: ${flags.getFile()[0]}: ${message}`);
            process.exitCode = 2;
            return;
        }

        inputStream = createReadStream(absolutePath, 'utf-8');
    }

    inputStream.on('error', (error) => {
        streamFailed = true;
        console.error(`grep: ${flags.getFile()?.[0] ?? file ?? 'stdin'}: ${error.message}`);
        process.exitCode = 2;
    });

    const rl = readline.createInterface({
        input: inputStream,
        output: process.stdout,
        terminal: false
    });

    rl.on('line', (line) => {
        const isMatch = matcher.match(line);

        if (isMatch) {
            hasMatch = true;
        }

        strategy.processLine(line, matcher, isMatch);
    });

    rl.on('close', () => {
        if (streamFailed) {
            return;
        }

        strategy.onClose();
        process.exitCode = hasMatch ? 0 : 1;
    });
}

main();
