const cloudinary = require("../cloudinary");

async function safeDestroy(publicId, options = {}) {
    if (!publicId) {
        return;
    }

    try {
        await cloudinary.uploader.destroy(publicId, options);
    } catch (error) {
        console.error(`Failed to delete Cloudinary asset ${publicId}`, error);
    }
}

async function deleteCloudinaryAssets(uploadedFiles = {}) {
    await safeDestroy(uploadedFiles.video?.public_id, { resource_type: "video" });
    await safeDestroy(uploadedFiles.thumbnail?.public_id, { resource_type: "image" });
    await Promise.all((uploadedFiles.materials || []).map((material) => (
        safeDestroy(material?.public_id, { resource_type: material?.resource_type || "raw" })
    )));
    await safeDestroy(uploadedFiles.practiceSheet?.public_id, { resource_type: "raw" });
}

module.exports = { deleteCloudinaryAssets };
