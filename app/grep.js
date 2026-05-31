import { Matcher } from './matcher.js';
import readline from 'node:readline';
import { Flags } from './settings/flags.js';
import { TerminalArgs } from './settings/terminal_args.js';
import { OutputStrategyFactory } from './strategies/output_strategy.js';

function main() {
  const terminalArgs = new TerminalArgs();
  const values = terminalArgs.getValues();
  const positionals = terminalArgs.getPositionals();

  const pattern = positionals[0];
  const flags = new Flags(values, pattern);

  if (flags.getPatterns().length === 0) {
    console.error("Expected a pattern");
    process.exitCode = 1;
    return;
  }

  const matcher = new Matcher(flags);
  const strategy = OutputStrategyFactory.getStrategy(flags);

  let hasMatch = false;

  const rl = readline.createInterface({
    input: process.stdin,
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
