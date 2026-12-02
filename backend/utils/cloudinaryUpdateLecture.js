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

async function updateLectureToCloudinary(req, res, next) {
    const uploaded = { materials: [] };
    req.uploadedFiles = uploaded;

    try {
        const video = req.files?.video?.[0];
        const thumbnail = req.files?.thumbnail?.[0];
        const practiceSheet = req.files?.practiceSheet?.[0];

        if (video) {
            uploaded.video = await upload(video, {
                resource_type: "video",
                folder: "lectures/videos",
            });
        }
        if (thumbnail) {
            uploaded.thumbnail = await upload(thumbnail, {
                resource_type: "image",
                folder: "lectures/thumbnails",
            });
        }
        for (const file of req.files?.materials || []) {
            uploaded.materials.push(await upload(file, {
                resource_type: "raw",
                folder: "lectures/materials",
            }));
        }
        if (practiceSheet) {
            uploaded.practiceSheet = {
                ...await upload(practiceSheet, {
                    resource_type: "raw",
                    folder: "lectures/practice",
                }),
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

module.exports = { updateLectureToCloudinary };
