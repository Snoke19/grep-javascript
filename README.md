# @own-grep

[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Type: Module](https://img.shields.io/badge/Type-ESM-blue)](https://nodejs.org/api/esm.html)

**A feature-rich grep implementation in JavaScript - Built as a Pet Project**

---

## 📖 About

**@own-grep** is a personal learning project—a pet project—implemented to understand the inner workings of the classic Unix `grep` command. Built with modern JavaScript (ESM), this tool provides robust pattern matching capabilities with support for multiple regex modes, file processing, and color highlighting.

> ⚠️ **Note**: This is a **pet project**, not intended for production use. It demonstrates best practices in software design, modular architecture, testing, and CLI application development using Node.js.

---

## ✨ Features

### ✅ Implemented & Supported

| Feature | Description |
|--------|-------------|
| **Multiple Regex Modes** | Support for `-G` (Basic), `-E` (Extended), `-F` (Fixed), and `-P` (Perl-compatible) regular expressions |
| **Pattern Input** | Patterns via command line, `-e` flag, or `-f` file |
| **File Processing** | Search in single or multiple files, or read from stdin |
| **Case Insensitive** | `-i` flag for case-insensitive matching |
| **Invert Match** | `-v` to select non-matching lines |
| **Word & Line Matching** | `-w` (whole word), `-x` (whole line) constraints |
| **Output Modes** | `-c` (count), `-l` (files with matches), `-L` (files without matches), `-o` (only matching part) |
| **Color Highlighting** | `--color=always|auto|never` to highlight matches with ANSI colors |
| **Multi-Pattern Search** | Use multiple `-e` or `-f` flags to match any of several patterns |
| **Error Handling** | Graceful handling of missing files, invalid patterns, and binary files |
| **Exit Codes** | Follows Unix conventions: 0 (match), 1 (no match), 2 (error) |

---

## 🚀 Installation

```bash
# Clone the repository
git clone <repository-url>
cd grep-javascript

# Install dependencies
npm install
```

> ⚠️ Requires Node.js 18+ due to ESM module usage.

---

## 📦 Usage

Run the grep command using Node.js:

```bash
# Basic usage
node app/main.js PATTERN [FILE...]

# With flags
node app/main.js -i -v PATTERN FILE

# Using nppx (if configured)
npx node app/main.js PATTERN FILE
```

You can also add it to your `package.json` scripts:

```json
{
  "scripts": {
    "grep": "node app/main.js"
  }
}
```

Then run:

```bash
npm run grep PATTERN FILE
```

---

## 📚 Command-Line Options

### Pattern Mode Selection

| Flag | Description | Default |
|------|-------------|--------|
| `-G`, `--basic-regexp` | Basic Regular Expressions (BRE) | ✅ |
| `-E`, `--extended-regexp` | Extended Regular Expressions (ERE) | |
| `-F`, `--fixed-strings` | Treat pattern as fixed string (no regex) | |
| `-P`, `--perl-regexp` | Perl-compatible Regular Expressions (PCRE) | |

> 💡 **Default mode is `-G` (Basic Regex)** when no mode is specified.

---

### Pattern Specification

| Flag | Description |
|------|-------------|
| `PATTERN` | Pattern to search for (positional argument) |
| `-e PATTERN`, `--regexp PATTERN` | Specify pattern (can be used multiple times) |
| `-f FILE`, `--file FILE` | Read patterns from file (one per line, can be used multiple times) |

---

### Matching Behavior

| Flag | Description |
|------|-------------|
| `-i`, `--ignore-case` | Ignore case distinctions in pattern and input |
| `--no-ignore-case` | Do not ignore case (default) |
| `-v`, `--invert-match` | Select non-matching lines |
| `-w`, `--word-regexp` | Match only whole words |
| `-x`, `--line-regexp` | Match only whole lines |

---

### Output Control

| Flag | Description |
|------|-------------|
| `-c`, `--count` | Print only count of matching lines per file |
| `-l`, `--files-with-matches` | Print only names of files containing matches |
| `-L`, `--files-without-match` | Print only names of files with no matches |
| `-o`, `--only-matching` | Show only the matching part of the line |
| `--color <when>` | Use markers to highlight matches: `always`, `auto`, `never` |

---

### File Input

| Argument | Description |
|---------|-------------|
| `FILE...` | One or more files to search |
| *(none)* | Read from stdin if no files specified |

---

## 🎯 Examples

### Basic Pattern Matching

```bash
# Search for "hello" in a file
node app/main.js hello file.txt

# Case-insensitive search
node app/main.js -i hello file.txt

# Invert match (show lines NOT containing pattern)
node app/main.js -v error log.txt
```

### Multiple Files

```bash
# Search in multiple files
node app/main.js pattern file1.txt file2.txt

# Show only filenames with matches
node app/main.js -l pattern *.txt

# Show only filenames WITHOUT matches
node app/main.js -L pattern *.txt
```

### Regex Modes

```bash
# Extended regex (support +, ?, |, etc.)
node app/main.js -E 'a+b' file.txt

# Fixed string (treat . as literal dot)
node app/main.js -F '192.168.1.1' access.log

# Basic regex (escape metacharacters)
node app/main.js -G 'a\+' file.txt

# Perl-compatible regex (lookarounds, etc.)
node app/main.js -P '(?<=@)\w+' emails.txt
```

### Output Formatting

```bash
# Count matching lines
node app/main.js -c pattern file.txt

# Show only matching part
node app/main.js -o '\d+' data.txt

# Highlight matches in color
node app/main.js --color=always pattern file.txt

# Multiple patterns (OR logic)
node app/main.js -e error -e warning app.log

# Patterns from file
node app/main.js -f patterns.txt data.txt
```

### Word and Line Constraints

```bash
# Match whole words only
node app/main.js -w cat story.txt

# Match whole lines only
node app/main.js -x 'exact line' config.txt

# Combine word and line matching
node app/main.js -w -x word file.txt
```

### Advanced Use Cases

```bash
# Count non-matching lines
node app/main.js -v -c pattern file.txt

# Show only matching parts with color
node app/main.js -o --color=always '\d+' numbers.txt

# Multiple patterns from file, case-insensitive
node app/main.js -i -f keywords.txt input.txt

# Search stdin (pipe from another command)
cat file.txt | node app/main.js pattern
```

---

## 🧪 Testing

This project includes comprehensive test coverage using **Jest**:

```bash
# Run all tests
npm test

# Or run Jest directly
node --experimental-vm-modules node_modules/jest/bin/jest.js
```

### Test Coverage Includes:
- All regex modes (`-G`, `-E`, `-F`, `-P`)
- Pattern parsing and validation
- File handling (single, multiple, missing)
- All output modes (`-c`, `-l`, `-L`, `-o`)
- Matching behaviors (`-i`, `-v`, `-w`, `-x`)
- Color highlighting
- Edge cases and error conditions
- Exit codes (0, 1, 2)

---

## 🏗️ Architecture

The project follows **industry best practices** with a clean, modular design:

```
app/
├── main.js              # CLI entry point (Commander.js setup)
├── grep.js              # Main orchestrator
├── match/
│   └── matcher.js       # Pattern matching engine
├── settings/
│   └── flags.js         # Configuration and flags processing
├── strategies/
│   └── output_strategy.js # Output formatting strategies
├── streaming/
│   ├── readStreamFile.js    # File stream handling
│   └── handleStreamError.js # Error handling for streams
└── tests/
    ├── cli.test.js      # Integration tests
    └── flags.test.js    # Unit tests for flags
```

### Key Design Principles:

- **Separation of Concerns**: Each module has a single responsibility
- **Strategy Pattern**: Output strategies are interchangeable
- **Stream Processing**: Efficient memory usage with Node.js streams
- **Error Handling**: Consistent error messages and exit codes
- **Testability**: Pure functions, dependency injection, easy mocking
- **Extensibility**: New features can be added without breaking existing code

---

## 🎨 Implementation Highlights

### Pattern Matching Engine
- Supports **4 regex modes** with proper transpilation
- Handles **BRE to ERE conversion** (e.g., `\+` → `+`)
- Validates pattern length and syntax
- Provides **highlighting** with ANSI color codes
- Supports **word boundaries** (`\b`) and **line anchors** (`^`, `$`)

### Output Strategies
- **Default**: Full matching lines
- **Count**: Line count per file
- **Only Matching**: Extract only the matching substring
- **Files With/Without Match**: Filename-only output
- All strategies support color highlighting

### File Processing
- Processes files sequentially for memory efficiency
- Handles **stdin** when no files specified
- Properly prefixes output with filenames in multi-file mode
- Gracefully handles missing files and directories

---

## 📊 Exit Codes

| Code | Meaning |
|------|--------|
| `0` | At least one match found |
| `1` | No matches found (pattern not present) |
| `2` | Error occurred (invalid pattern, missing file, etc.) |

This follows the standard Unix `grep` exit code convention.

---

## 🛠️ Technical Stack

| Component | Technology |
|---------|------------|
| Runtime | Node.js 18+ |
| Module System | ESM (ECMAScript Modules) |
| CLI Framework | [Commander.js](https://github.com/tj/commander.js) v15 |
| Testing | [Jest](https://jestjs.io/) v30 |
| Language | JavaScript (Modern ES2023+) |
| Pattern Matching | Native JavaScript `RegExp` |

---

## 📜 License

MIT License - See [LICENSE](LICENSE) file for details.

---

## 🤝 Contributing

While this is a pet project, contributions and feedback are welcome! Feel free to:
- Report bugs or suggest features via issues
- Submit pull requests with improvements
- Use this as a learning resource

---

## 🎓 Learning Resources

This project demonstrates:
- CLI application development with Node.js
- Modular architecture and SOLID principles
- Strategy pattern implementation
- Stream-based file processing
- Comprehensive testing with Jest
- Regular expression handling
- Error handling best practices
- Exit code conventions

---

## 📞 Support

For questions or issues, please refer to the project's issue tracker (if available) or review the source code.

---

*Built with ❤️ as a passion project to learn and share.*

*"The best way to learn is to build."*

---

© 2024 @own-grep - A JavaScript grep implementation
