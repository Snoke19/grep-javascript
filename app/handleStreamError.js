function handleStreamError(error, fileName, onError) {
    let message = error.message;

    switch (error.code) {
        case "ENOENT":
            message = "No such file or directory";
            break;
        case "EISDIR":
            message = "Is a directory";
            break;
        case "EACCES":
            message = "Permission denied";
            break;
    }

    console.error(`grep: ${fileName ?? "stdin"}: ${message}`);

    process.exitCode = 2;

    onError?.();
}

export {handleStreamError};