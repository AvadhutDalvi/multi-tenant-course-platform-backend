const mongoose = require("mongoose");
const { usermodel, coursemodel, purchasemodel, lecturemodel, progressmodel, channelmodel } = require("../db");
const { verifyAuthToken } = require("../tokens");

function createAuthMiddleware({ userModel = usermodel, verifyToken = verifyAuthToken } = {}) {
    return async function authMiddleware(req, res, next) {
        const authHeader = req.headers.authorization;
        const match = typeof authHeader === "string"
            ? authHeader.match(/^Bearer ([^\s]+)$/i)
            : null;

        if (!match) {
            return res.status(401).json({ message: "A valid Bearer token is required" });
        }

        let decoded;
        try {
            decoded = verifyToken(match[1]);
        } catch {
            return res.status(401).json({ message: "Invalid or expired token" });
        }

        if (!decoded.sub || !mongoose.Types.ObjectId.isValid(decoded.sub)) {
            return res.status(401).json({ message: "Invalid token identity" });
        }

        const user = await userModel.findById(decoded.sub)
            .select("_id role firstname")
            .lean();

        if (!user) {
            return res.status(401).json({ message: "User no longer exists" });
        }

        req.user = {
            id: user._id.toString(),
            role: user.role,
            name: user.firstname,
        };
        return next();
    };
}

const authMiddleware = createAuthMiddleware();

function roleMiddleware(requiredRole) {
    return function (req, res, next) {
        if (!req.user) {
            return res.status(401).json({ message: "Authentication required" });
        }
        if (req.user.role !== requiredRole) {
            return res.status(403).json({ message: "Access denied" });
        }
        return next();
    };
}

async function requireCourseOwner(req, res, next) {
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
        return res.status(400).json({ message: "Invalid course id" });
    }

    const course = await coursemodel.findById(courseId);
    if (!course) {
        return res.status(404).json({ message: "Course not found" });
    }

    const channel = await channelmodel.findById(course.channel).lean();
    if (!channel?.owner || channel.owner.toString() !== req.user.id) {
        return res.status(403).json({ message: "Access denied" });
    }

    req.course = course;
    req.channel = channel;
    return next();
}

async function requireLectureOwner(req, res, next) {
    const { lectureId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(lectureId)) {
        return res.status(400).json({ message: "Invalid lecture id" });
    }

    const lecture = await lecturemodel.findById(lectureId);
    if (!lecture) {
        return res.status(404).json({ message: "Lecture not found" });
    }

    const course = await coursemodel.findById(lecture.course);
    const channel = course ? await channelmodel.findById(course.channel).lean() : null;

    if (!channel?.owner || channel.owner.toString() !== req.user.id) {
        return res.status(403).json({ message: "Access denied" });
    }

    req.lecture = lecture;
    req.course = course;
    req.channel = channel;
    return next();
}

async function requireCourseEnrollment(req, res, next) {
    const { courseId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
        return res.status(400).json({ message: "Invalid course id" });
    }

    const purchase = await purchasemodel.exists({
        student: req.user.id,
        course: courseId,
    });
    if (!purchase) {
        return res.status(403).json({ message: "Not enrolled in this course" });
    }

    let progress;
    try {
        progress = await progressmodel.findOneAndUpdate(
            { student: req.user.id, course: courseId },
            { $setOnInsert: { student: req.user.id, course: courseId } },
            { returnDocument: "after", upsert: true }
        );
    } catch (error) {
        if (error.code !== 11000) {
            throw error;
        }
        progress = await progressmodel.findOne({
            student: req.user.id,
            course: courseId,
        });
    }
    req.progress = progress;
    return next();
}

module.exports = {
    authMiddleware,
    createAuthMiddleware,
    roleMiddleware,
    requireCourseOwner,
    requireLectureOwner,
    requireCourseEnrollment,
};
