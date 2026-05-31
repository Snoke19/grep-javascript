import path from "node:path";
import {createReadStream, statSync} from "node:fs";

function readStreamFile(file) {

    if (file && file.length > 0) {
        const absolutePath = path.resolve(process.cwd(), file[0]);

        try {
            const stats = statSync(absolutePath);
            if (!stats.isFile()) {
                console.error(`grep: ${file[0]}: Is not a file`);
                process.exitCode = 2;
                return;
            }
        } catch (error) {
            const message = error.code === 'ENOENT' ? 'No such file or directory' : error.message;
            console.error(`grep: ${file[0]}: ${message}`);
            process.exitCode = 2;
            return null;
        }

        return createReadStream(absolutePath, {encoding: "utf8"});
    }

    return process.stdin;
}

export {readStreamFile}