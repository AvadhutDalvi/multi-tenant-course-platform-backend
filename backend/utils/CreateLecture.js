const { lecturemodel } = require("../db");
const { deleteCloudinaryAssets } = require("../utils/deleteCloudinaryAssets");

async function createLecture(req, res) {
  let createdLecture;
  let lectureSaved = false;
  try {
    const { courseId } = req.params;

    const {
      title,
      description,
      module,
      order,
      status,
      duration
    } = req.body;

    // 🔥 1. BASIC VALIDATION
    if (typeof title !== "string" || !title.trim()) {
      await deleteCloudinaryAssets(req.uploadedFiles);
      return res.status(400).json({
        message: "Lecture title is required"
      });
    }

    if (typeof module !== "string" || !module.trim()) {
      await deleteCloudinaryAssets(req.uploadedFiles);
      return res.status(400).json({
        message: "Module is required"
      });
    }
    if (title.trim().length > 150 || module.trim().length > 100 ||
        (description !== undefined && (typeof description !== "string" || description.length > 20000)) ||
        (duration !== undefined && (typeof duration !== "string" || duration.length > 20))) {
      await deleteCloudinaryAssets(req.uploadedFiles);
      return res.status(400).json({ message: "Lecture fields are invalid" });
    }
    if (status !== undefined && !["draft", "review", "published"].includes(status)) {
      await deleteCloudinaryAssets(req.uploadedFiles);
      return res.status(400).json({ message: "Invalid lecture status" });
    }

    // order optional → auto assign if not provided
    let lectureOrder = order === undefined || order === "" ? null : Number(order);

    if (lectureOrder !== null && (!Number.isInteger(lectureOrder) || lectureOrder < 1)) {
      await deleteCloudinaryAssets(req.uploadedFiles);
      return res.status(400).json({
        message: "Lecture order must be a positive whole number"
      });
    }

    // 🔥 2. GET UPLOADED FILES FROM MIDDLEWARE
    const {
      video,
      thumbnail,
      materials,
      practiceSheet
    } = req.uploadedFiles || {};

    if (!video) {
      await deleteCloudinaryAssets(req.uploadedFiles);
      return res.status(400).json({
        message: "Video upload failed or missing"
      });
    }

    // 🔥 4. AUTO ORDER (if not provided)
    if (lectureOrder === null) {
      const count = await lecturemodel.countDocuments({ course: courseId });
      lectureOrder = count + 1;
    }

    // 🔥 5. CLEAN DATA PREPARATION
    const lectureData = {
      title: title.trim(),
      description: description?.trim() || "",
      module: module.trim(),
      order: lectureOrder,
      status: status || "draft",
      duration: duration || "",

      course: courseId,

      video,
      thumbnail: thumbnail || undefined,
      materials: materials || [],
      practiceSheet: practiceSheet || undefined,
    };

    // 🔥 5. CREATE LECTURE
    createdLecture = await lecturemodel.create(lectureData);
    lectureSaved = true;

    // 🔥 6. RETURN UPDATED LECTURES
    const lectures = await lecturemodel
      .find({ course: courseId })
      .sort({ order: 1 })
      .lean();

    return res.status(201).json({
      message: "Lecture added successfully",
      lecture: createdLecture,
      lectures
    });

  } catch (error) {

    //rollback the cloudinary files
    if (!lectureSaved) {
      if (createdLecture) {
        await lecturemodel.deleteOne({ _id: createdLecture._id });
      }
      await deleteCloudinaryAssets(req.uploadedFiles);
    }

    console.error("createLecture:", error);

    return res.status(500).json({
      message: "Failed to create lecture"
    });
  }
}

module.exports = { createLecture };