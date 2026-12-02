const cloudinary = require("../cloudinary");
const { cleanupTemporaryUploads } = require("./tempUploads");

async function uploadToCloudinary(file, folder = "general") {
    if (!file?.path) {
        throw new Error("No upload file was provided");
    }

    try {
        const result = await cloudinary.uploader.upload(file.path, {
            folder,
            resource_type: "auto",
        });
        return {
            url: result.secure_url,
            public_id: result.public_id,
        };
    } finally {
        await cleanupTemporaryUploads([file]);
    }
}

module.exports = { uploadToCloudinary };
