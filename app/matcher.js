function escapeForRegex(text) {
    return text.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&");
}

function buildRegexSource(pattern) {
    let i = 0;
    let src = '';
    while (i < pattern.length) {
        const ch = pattern[i];
        if (ch === '\\') {
            const next = pattern[i+1];
            if (!next) {
                // trailing backslash, treat as literal
                src += escapeForRegex('\\');
                i += 1;
                continue;
            }
            // support \\d and \\w as special tokens
            if (next === 'd' || next === 'w') {
                src += `\\${next}`;
            } else {
                // treat unknown escapes as literal of the next char
                src += escapeForRegex(next);
            }
            i += 2;
        } else if (ch === '[') {
            // find closing ]
            const end = pattern.indexOf(']', i+1);
            if (end === -1) throw new Error(`Unterminated character class in pattern ${pattern}`);
            const inner = pattern.slice(i+1, end);
            // keep inner as-is to allow ranges and negation
            src += '[' + inner + ']';
            i = end + 1;
        } else if (ch === '^' && i === 0) {
            src += '^';
            i += 1;
        } else {
            src += escapeForRegex(ch);
            i += 1;
        }
    }
    return src;
}

function matchPattern(inputLine, pattern) {
    const source = buildRegexSource(pattern);
    const re = new RegExp(source);
    return re.test(inputLine);
}

export { matchPattern };