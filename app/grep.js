import { Matcher } from './matcher.js';
import readline from 'node:readline';
import { Flags } from './settings/flags.js';
import { TerminalArgs } from './settings/terminal_args.js';
import { OutputStrategyFactory } from './strategies/output_strategy.js';
import path from 'node:path';
import { createReadStream, existsSync } from 'node:fs';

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

  const matcher = new Matcher(flags);
  const strategy = OutputStrategyFactory.getStrategy(flags);

  let hasMatch = false;

  let inputStream = process.stdin;


  if (flags.getFile()) {
    const absolutePath = path.resolve(process.cwd(), flags.getFile()[0]);
    if (!existsSync(absolutePath)) {
      console.error(`grep: ${file}: No such file or directory`);
      process.exit(2);
    }
    inputStream = createReadStream(absolutePath, 'utf-8');
  }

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
    strategy.onClose();
    process.exitCode = hasMatch ? 0 : 1;
  });
}

main();
