import path from "node:path";
import {createReadStream, statSync} from "node:fs";

function readStreamFile(fileName) {

    if (fileName) {
        const absolutePath = path.resolve(process.cwd(), fileName);

        try {
            const stats = statSync(absolutePath);
            if (!stats.isFile()) {
                console.error(`grep: ${fileName}: Is not a file`);
                process.exitCode = 2;
                return;
            }
        } catch (error) {
            const message = error.code === 'ENOENT' ? 'No such file or directory' : error.message;
            console.error(`grep: ${fileName}: ${message}`);
            process.exitCode = 2;
            return null;
        }

        return createReadStream(absolutePath, {encoding: "utf8"});
    }

    return process.stdin;
}

export {readStreamFile}