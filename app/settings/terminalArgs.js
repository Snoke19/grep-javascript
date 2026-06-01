import {parseArgs} from 'node:util';

export class TerminalArgs {
    constructor() {
        const {values, positionals} = parseArgs({
            args: process.argv.slice(2),
            options: {
                E: {type: 'boolean'},
                F: {type: 'boolean'},
                G: {type: 'boolean'},
                P: {type: 'boolean'},

                e: {type: 'string', multiple: true},
                o: {type: 'boolean'},
                c: {type: 'boolean'},
                color: {type: 'string', default: 'never'},
                f: {type: 'string', short: 'f', multiple: true},
            },
            allowPositionals: true
        });

        this.values = values;
        this.positionals = positionals;
    }

    getValues() {
        return this.values;
    }

    getPositionals() {
        return this.positionals;
    }
}