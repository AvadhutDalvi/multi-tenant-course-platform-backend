const fs = require("fs/promises");

async function cleanupTemporaryUploads(files) {
    const uploads = Array.isArray(files)
        ? files
        : Object.values(files || {}).flat();

    await Promise.all(uploads.map(async (file) => {
        if (!file?.path) {
            return;
        }
        try {
            await fs.unlink(file.path);
        } catch (error) {
            if (error.code !== "ENOENT") {
                throw error;
            }
        }
    }));
}

module.exports = { cleanupTemporaryUploads };
