const cloudinary = require("../cloudinary");
const { cleanupTemporaryUploads } = require("./tempUploads");
const { deleteCloudinaryAssets } = require("./deleteCloudinaryAssets");

async function upload(file, options) {
    const result = await cloudinary.uploader.upload(file.path, options);
    return {
        url: result.secure_url,
        public_id: result.public_id,
    };
}

function isHttpsUrl(value) {
    try {
        return new URL(value).protocol === "https:";
    } catch {
        return false;
    }
}

async function uploadLectureToCloudinary(req, res, next) {
    const uploaded = { materials: [] };
    req.uploadedFiles = uploaded;

    try {
        const videoFile = req.files?.video?.[0];
        const thumbnailFile = req.files?.thumbnail?.[0];
        const videoUrl = req.body.videoUrl;
        const thumbnailUrl = req.body.thumbnailUrl;

        if (!videoFile && !videoUrl) {
            const error = new Error("A video file or HTTPS video URL is required");
            error.status = 400;
            throw error;
        }
        if (videoFile) {
            uploaded.video = await upload(videoFile, {
                resource_type: "video",
                folder: "lectures/videos",
            });
        } else if (isHttpsUrl(videoUrl)) {
            uploaded.video = { url: videoUrl, public_id: null };
        } else {
            const error = new Error("Video URL must use HTTPS");
            error.status = 400;
            throw error;
        }

        if (thumbnailFile) {
            uploaded.thumbnail = await upload(thumbnailFile, {
                resource_type: "image",
                folder: "lectures/thumbnails",
            });
        } else if (thumbnailUrl) {
            if (!isHttpsUrl(thumbnailUrl)) {
                const error = new Error("Thumbnail URL must use HTTPS");
                error.status = 400;
                throw error;
            }
            uploaded.thumbnail = { url: thumbnailUrl, public_id: null };
        }

        let materialsMeta;
        try {
            materialsMeta = JSON.parse(req.body.materialsMeta || "[]");
        } catch {
            const error = new Error("Invalid materials metadata");
            error.status = 400;
            throw error;
        }
        if (!Array.isArray(materialsMeta)) {
            const error = new Error("Materials metadata must be an array");
            error.status = 400;
            throw error;
        }

        const materialFiles = req.files?.materials || [];
        for (const [index, file] of materialFiles.entries()) {
            const material = await upload(file, {
                resource_type: "raw",
                folder: "lectures/materials",
            });
            uploaded.materials.push({
                ...material,
                title: typeof materialsMeta[index]?.title === "string"
                    ? materialsMeta[index].title.trim()
                    : file.originalname,
            });
        }

        const practiceSheet = req.files?.practiceSheet?.[0];
        if (practiceSheet) {
            const result = await upload(practiceSheet, {
                resource_type: "raw",
                folder: "lectures/practice",
            });
            uploaded.practiceSheet = {
                ...result,
                title: req.body.practiceSheetTitle || practiceSheet.originalname,
            };
        }

        return next();
    } catch (error) {
        await deleteCloudinaryAssets(uploaded);
        return next(error);
    } finally {
        await cleanupTemporaryUploads(req.files || {});
    }
}

module.exports = { uploadLectureToCloudinary };
