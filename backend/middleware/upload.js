const multer = require("multer");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const storage = multer.diskStorage({
    destination: os.tmpdir(),
    filename(req, file, callback) {
        callback(null, `course-platform-${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    },
});

const upload = multer({
    storage,
    limits: {
        fileSize: 500 * 1024 * 1024,
        files: 13,
        fields: 30,
        parts: 45,
    },
    fileFilter(req, file, callback) {
        const allowedTypes = {
            video: ["video/mp4", "video/webm", "video/quicktime", "video/x-msvideo"],
            thumbnail: ["image/jpeg", "image/png", "image/webp", "image/gif"],
            image: ["image/jpeg", "image/png", "image/webp", "image/gif"],
            logo: ["image/jpeg", "image/png", "image/webp", "image/gif"],
            banner: ["image/jpeg", "image/png", "image/webp", "image/gif"],
            materials: [
                "application/pdf",
                "application/msword",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            ],
            practiceSheet: [
                "application/pdf",
                "application/msword",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            ],
        };
        const allowed = allowedTypes[file.fieldname];
        if (!allowed || !allowed.includes(file.mimetype)) {
            const error = new Error("Unsupported file field or file type");
            error.status = 400;
            return callback(error);
        }
        return callback(null, true);
    },
});

const uploadLectureFiles = upload.fields([
    { name: "video", maxCount: 1 },
    { name: "thumbnail", maxCount: 1 },
    { name: "materials", maxCount: 10 },
    { name: "practiceSheet", maxCount: 1 },
]);

const updateLectureFiles = upload.fields([
    { name: "video", maxCount: 1 },
    { name: "thumbnail", maxCount: 1 },
    { name: "materials", maxCount: 10 },
    { name: "practiceSheet", maxCount: 1 },
]);

const uploadCourseImage = upload.single("image");
const uploadChannelImages = upload.fields([
    { name: "logo", maxCount: 1 },
    { name: "banner", maxCount: 1 },
]);

module.exports = {
    uploadLectureFiles,
    uploadCourseImage,
    uploadChannelImages,
    updateLectureFiles,
};
