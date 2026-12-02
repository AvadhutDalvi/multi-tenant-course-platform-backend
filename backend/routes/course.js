const { Router } = require("express");
const mongoose = require("mongoose");
const CourseRouter = Router();
const { coursemodel, purchasemodel, lecturemodel, progressmodel, channelmodel } = require("../db");
const { authMiddleware, roleMiddleware,requireCourseOwner,requireLectureOwner,requireCourseEnrollment} = require("../middleware/auth");
const { uploadLectureFiles, updateLectureFiles } = require("../middleware/upload");
const { uploadLectureToCloudinary } = require("../utils/cloudinaryUploadLecture")
const { updateLectureToCloudinary } = require("../utils/cloudinaryUpdateLecture")
const { uploadCourseImage } = require("../middleware/upload.js");
const { uploadToCloudinary } = require("../utils/cloudinaryUpload.js");
const { createLecture } = require("../utils/CreateLecture.js");
const { updateLecture } = require("../utils/UpdateLecture.js");
const { publishLecture } = require("../utils/publishLecture.js");
const { getProgressCounts } = require("../utils/progress");
const { cleanupTemporaryUploads } = require("../utils/tempUploads");
const { deleteCloudinaryAssets } = require("../utils/deleteCloudinaryAssets");
const { createEnrollment } = require("../utils/enrollment");


// Consolidated LMS data for a course
async function learnCourse(req, res) {
    try {
        const { courseId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(courseId)) {
            return res.status(400).json({ message: "Invalid course ID" });
        }

        // 1️⃣ Verify enrollment via progress document
        const progress = req.progress;

        // 2️⃣ Fetch course
        const courseDoc = await coursemodel.findById(courseId)
            .select("title description price image channel createdAt status updatedAt")
            .lean();
        if (!courseDoc) {
            return res.status(404).json({
                message: "Course not found"
            });
        }

        // Optionally attach channel name + slug
        let course = courseDoc;
        if (courseDoc.channel) {
            const chan = await channelmodel
                .findById(courseDoc.channel)
                .select("name slug")
                .lean();

            if (chan) {
                course = {
                    ...courseDoc,
                    channel: {
                        _id: chan._id,
                        name: chan.name,
                        slug: chan.slug
                    }
                };
            }
        }

        // 3️⃣ Fetch lectures for this course
        const lectures = await lecturemodel
            .find({ course: courseId, status: "published" })
            .sort({ order: 1 })
            .lean();

        const totalLectures = lectures.length;

        // 4️⃣ Determine current lecture
        const progressCounts = getProgressCounts(progress, lectures);
        const availableLectureIds = new Set(lectures.map((lecture) => lecture._id.toString()));
        const completedLectureIds = (progress.completedLectures || [])
            .filter((id) => availableLectureIds.has(id.toString()));
        const completedSet = new Set(completedLectureIds.map((id) => id.toString()));

        let currentLecture = null;
        if (lectures.length > 0) {
            currentLecture =
                lectures.find((lec) => !completedSet.has(String(lec._id))) ||
                lectures[lectures.length - 1];
        }

        // 5️⃣ Recalculate stats safely
        return res.json({
            course,
            lectures,
            progress: {
                completedLectures: completedLectureIds,
                percentage: progressCounts.percentage
            },
            currentLecture,
            stats: {
                totalLectures,
                completedCount: progressCounts.completed
            }
        });
    } catch (err) {
        console.error("Error in learnCourse:", err);
        return res.status(500).json({
            message: "Failed to load course learn data"
        });
    }
}

//progress
CourseRouter.get(
    "/:courseId/progress",
    authMiddleware,
    roleMiddleware("student"),
    requireCourseEnrollment,
    async function (req, res) {

        const { courseId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(courseId)) {
            return res.status(400).json({ message: "Invalid course ID" });
        }

        const progress =req.progress;

        const lectures = await lecturemodel.find({
            course: courseId,
            status: "published",
        }).select("_id").lean();
        const counts = getProgressCounts(progress, lectures);

        res.json({
            completedLectures: counts.completed,
            totalLectures: counts.total,
            percentage: counts.percentage
        });
    }
);

// consolidated LMS data for a course
CourseRouter.get(
    "/:courseId/learn",
    authMiddleware,
    roleMiddleware("student"),
    requireCourseEnrollment,
    learnCourse
);

//mark lecture complete
CourseRouter.post(
    "/:courseId/lecture/:lectureId/complete",
    authMiddleware,
    roleMiddleware("student"),
    requireCourseEnrollment,
    async function (req, res) {

        const { courseId, lectureId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(courseId) || !mongoose.Types.ObjectId.isValid(lectureId)) {
            return res.status(400).json({ message: "Invalid course or lecture ID" });
        }

        const lecture = await lecturemodel.findOne({
            _id: lectureId,
            course: courseId,
            status: "published",
        });

        if (!lecture) {
            return res.status(404).json({ message: "Lecture not found in this course" });
        }

        const publishedLectures = await lecturemodel.find({
            course: courseId,
            status: "published",
        }).select("_id").lean();
        const publishedIds = publishedLectures.map((item) => item._id);
        const completedExpression = {
            $setUnion: [
                { $ifNull: ["$completedLectures", []] },
                { $literal: [lecture._id] },
            ],
        };
        const validCompletedCount = {
            $size: {
                $setIntersection: [completedExpression, { $literal: publishedIds }],
            },
        };
        const totalLectures = publishedIds.length;
        const progress = await progressmodel.findOneAndUpdate(
            { student: req.user.id, course: courseId },
            [{
                $set: {
                    completedLectures: completedExpression,
                    percentage: totalLectures === 0 ? 0 : {
                        $round: [{
                            $multiply: [{
                                $divide: [validCompletedCount, totalLectures],
                            }, 100],
                        }, 0],
                    },
                },
            }],
            { returnDocument: "after", updatePipeline: true }
        );
        const alreadyCompleted = (req.progress.completedLectures || [])
            .some((id) => id.toString() === lectureId);

        return res.json({
            message: alreadyCompleted ? "Lecture already completed" : "Lecture marked as complete",
            percentage: progress.percentage
        });
    }
);




// add lecture (educator only, ownership validated)
CourseRouter.post(
    "/:courseId/lecture",
    authMiddleware,
    roleMiddleware("educator"),
    requireCourseOwner,
    uploadLectureFiles,
    uploadLectureToCloudinary,
    createLecture
);

// update lecture (educator only, course + lecture ownership validated)
CourseRouter.put(
    "/lecture-update/:lectureId",
    authMiddleware,
    roleMiddleware("educator"),
    requireLectureOwner,
    updateLectureFiles,
    updateLectureToCloudinary,
    updateLecture
);
      
//publish Lecture
CourseRouter.patch(
    "/lecture/:lectureId/publish",
    authMiddleware,
    roleMiddleware("educator"),
    requireLectureOwner,
    publishLecture
);

CourseRouter.patch(
    "/:courseId/publish",
    authMiddleware,
    roleMiddleware("educator"),
    requireCourseOwner,
    async function (req, res) {
        try {
            const course = req.course;
            if (course.status !== "published") {
                course.status = "published";
                course.updatedAt = new Date();
                await course.save();
            }

            return res.json({
                message: "Course published successfully",
                course: {
                    _id: course._id,
                    title: course.title,
                    status: course.status,
                },
            });
        } catch (error) {
            console.error("Publish course failed", error);
            return res.status(500).json({
                message: "Failed to publish course",
            });
        }
    }
);

// delete lecture (educator only, course + lecture ownership validated)
CourseRouter.delete(
    "/:courseId/lecture/:lectureId",
    authMiddleware,
    roleMiddleware("educator"),
    requireCourseOwner,
    async function (req, res) {
        try {
            const { courseId, lectureId } = req.params;

            if (!mongoose.Types.ObjectId.isValid(courseId) || !mongoose.Types.ObjectId.isValid(lectureId)) {
                return res.status(400).json({ message: "Invalid course or lecture ID" });
            }

            const lecture = await lecturemodel.findOne({
                _id: lectureId,
                course: courseId
            });
            if (!lecture) {
                return res.status(404).json({ message: "Lecture not found" });
            }

            await lecturemodel.findByIdAndDelete(lectureId);

            await deleteCloudinaryAssets({
                video: lecture.video,
                thumbnail: lecture.thumbnail,
                materials: lecture.materials,
                practiceSheet: lecture.practiceSheet,
            });

            const lectures = await lecturemodel
                .find({ course: courseId })
                .sort({ createdAt: 1 })
                .lean();

            res.json({ message: "Lecture deleted", lectures });
        } catch (error) {
            console.error("Delete lecture failed", error);
            res.status(500).json({ message: "Failed to delete lecture" });
        }
    }
);

//enrolled
CourseRouter.get(
    "/enrolled",
    authMiddleware,
    roleMiddleware("student"),
    async function (req, res) {
        try {
            const userId = req.user.id;

            // 1. Get purchased courses
            const purchases = await purchasemodel.find({
                student: userId
            }).populate("course");

            // 2. Get progress data
            const progressData = await progressmodel.find({
                student: userId
            });

            // 3. Convert progress to map (fast lookup)
            const progressMap = new Map();

            progressData.forEach(p => {
                progressMap.set(p.course.toString(), p);
            });

            // 4. Merge everything
            const enrolledCourses = await Promise.all(
                purchases.map(async (p) => {
                    const course = p.course;
                    if (!course) {
                        return null;
                    }

                    const progress = progressMap.get(course._id.toString());

                    const lectures = await lecturemodel.find({
                        course: course._id,
                        status: "published",
                    }).select("_id").lean();
                    const counts = progress
                        ? getProgressCounts(progress, lectures)
                        : { completed: 0, percentage: 0 };

                    return {
                        _id: course._id,
                        title: course.title,
                        description: course.description,
                        price: course.price,
                        image: course.image,
                        progress: counts.percentage,
                        completedLectures: counts.completed,
                        totalLectures: lectures.length,
                    };
                })
            );

            res.json({
                courses: enrolledCourses.filter(Boolean)
            });

        } catch (err) {
            console.error(err);
            res.status(500).json({
                message: "Failed to fetch enrolled courses"
            });
        }
    }
);

//purchase
CourseRouter.post(
    "/purchase",
    authMiddleware,
    roleMiddleware("student"),
    async function (req, res) {

        const { courseId } = req.body;

        try {
            if (!mongoose.Types.ObjectId.isValid(courseId)) {
                return res.status(400).json({ message: "Invalid course ID" });
            }
            // 1️⃣ Check course exists
            const course = await coursemodel.findById(courseId);

            if (!course) {
                return res.status(404).json({
                    message: "Course not found"
                });
            }

            //check is avaible to purchase
            if (course.status !== "published") {
                return res.status(403).json({ message: "Course is not available for purchase" });
            }

            const existingPurchase = await purchasemodel.exists({
                student: req.user.id,
                course: courseId,
            });
            if (existingPurchase) {
                return res.status(409).json({ message: "Course already purchased" });
            }

            try {
                await createEnrollment({
                    purchaseModel: purchasemodel,
                    progressModel: progressmodel,
                    studentId: req.user.id,
                    courseId,
                });
            } catch (error) {
                if (error.code === 11000) {
                    return res.status(409).json({ message: "Course already purchased" });
                }
                throw error;
            }

            return res.status(201).json({
                message: "Course purchased successfully"
            });

        } catch (err) {
            console.error("Course purchase failed", err);
            res.status(500).json({
                message: "Error purchasing course"
            });
        }
    }
);





// create course (educator must have a channel first)


CourseRouter.post(
    "/create",
    authMiddleware,
    roleMiddleware("educator"),
    uploadCourseImage, // 👈 multer middleware
    async function (req, res) {
        const { title, description, price } = req.body;
        let imageAsset;

        try {
            const parsedPrice = Number(price);
            if (typeof title !== "string" || !title.trim() || title.trim().length > 150) {
                await cleanupTemporaryUploads(req.file ? [req.file] : []);
                return res.status(400).json({ message: "A course title of at most 150 characters is required" });
            }
            if (price === undefined || String(price).trim() === "" || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
                await cleanupTemporaryUploads(req.file ? [req.file] : []);
                return res.status(400).json({ message: "Course price must be a non-negative number" });
            }
            if (description !== undefined && (typeof description !== "string" || description.length > 20000)) {
                await cleanupTemporaryUploads(req.file ? [req.file] : []);
                return res.status(400).json({ message: "Course description is invalid" });
            }

            // 🔒 Check educator channel
            const channel = await channelmodel.findOne({ owner: req.user.id });
            if (!channel) {
                await cleanupTemporaryUploads(req.file ? [req.file] : []);
                return res.status(400).json({
                    message: "You must create a channel before creating courses"
                });
            }

            let imageURL;

            // ☁️ Upload image if provided
            if (req.file) {
                imageAsset = await uploadToCloudinary(req.file, "courses");
                imageURL = imageAsset.url;
            }

            // 💾 Create course
            const course = await coursemodel.create({
                title: title.trim(),
                description: description?.trim(),
                price: parsedPrice,
                image: imageURL,
                channel: channel._id
            });

            // 📤 Response
            return res.status(201).json({
                message: "Course created successfully",
                courseId: course._id
            });

        } catch (err) {
            await deleteCloudinaryAssets({ thumbnail: imageAsset });
            await cleanupTemporaryUploads(req.file ? [req.file] : []);
            console.error("Create Course Error:", err);

            res.status(500).json({
                message: "Error creating course"
            });
        }
    }
);

// get courses created by the educator (via their channel)
CourseRouter.get(
    "/creator",
    authMiddleware,
    roleMiddleware("educator"),
    async function (req, res) {
        try {
            const channel = await channelmodel.findOne({
                owner: req.user.id
            });

            if (!channel) {
                return res.json({ courses: [] });
            }

            const courses = await coursemodel.find({
                channel: channel._id
            });



            const enrichedCourses = await Promise.all(
                courses.map(async (course) => {
                    const students = await purchasemodel.countDocuments({
                        course: course._id
                    });

                    return {
                        _id: course._id,
                        title: course.title,
                        description: course.description,
                        price: course.price,
                        image: course.image,
                        status: course.status || "draft",
                        students,
                        estimatedGrossRevenue: students * course.price,
                        revenueIsEstimate: true,
                    };
                })
            );

            res.json({
                courses: enrichedCourses,
                owner: req.user.name,
            });

        } catch (error) {
            console.error("Fetch educator courses failed", error);
            res.status(500).json({
                message: "Error fetching educator courses"
            });
        }
    }
);



//all
CourseRouter.get("/all", async function (req, res) {
    const courses = await coursemodel.find({ status: "published" })
        .select("title description price image channel createdAt status updatedAt")
        .lean();
    res.json({ courses });
});

CourseRouter.get("/:courseId",
    authMiddleware,
    roleMiddleware("educator"),
    requireCourseOwner,
    async (req, res) => {
        try {
            const { courseId } = req.params;

            if (!mongoose.Types.ObjectId.isValid(courseId)) {
                return res.status(400).json({
                    message: "Invalid course ID"
                });
            }

            const course = req.course;

            //validate the course owner is the the logged educator
            const channel = req.channel;

            // Fetch lectures separately (no populate — avoids strictPopulate error)
            const lectures = await lecturemodel
                .find({ course: courseId })
                .sort({ createdAt: 1 })
                .lean();





            res.json({
                course: {
                    ...course.toObject(),
                    lectures
                }
            });
        } catch (error) {
            console.error("Fetch educator course failed", error);
            res.status(500).json({ message: "Failed to fetch course" });
        }
    });


//get data of lecture by :lectureid
CourseRouter.get(
    "/lecture/:lectureId",
    authMiddleware,
    roleMiddleware("educator"),
    
    async (req, res) => {
        try {
            const { lectureId } = req.params;

            if (!mongoose.Types.ObjectId.isValid(lectureId)) {
                return res.status(400).json({ message: "Invalid lecture ID" });
            }

            const lecture = await lecturemodel.findById(lectureId);
            if (!lecture) return res.status(404).json({ message: "Lecture not found" });

            const course = await coursemodel.findById(lecture.course);
            if (!course) return res.status(404).json({ message: "Course not found" });

            const channel = await channelmodel.findById(course.channel);
            if (!channel || channel.owner.toString() !== req.user.id) {
                return res.status(403).json({ message: "Access denied" });
            }

            res.json({ lecture });

        } catch (error) {
            console.error("Fetch educator lecture failed", error);
            res.status(500).json({
                message: "Failed to fetch lecture"
            });
        }
    }
);


module.exports = {

    CourseRouter: CourseRouter
}
