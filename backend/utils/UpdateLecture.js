const { deleteCloudinaryAssets } = require("../utils/deleteCloudinaryAssets");

async function updateLecture(req, res) {
    let lectureSaved = false;
    const assetsToDelete = { materials: [] };
    try {

        const lecture = req.lecture;

        let oldVideo = null;
        let oldThumbnail = null;
        let oldPracticeSheet = null;

        // Update logic 

        if (req.body.title !== undefined) {
            if (typeof req.body.title !== "string" || !req.body.title.trim() || req.body.title.trim().length > 150) {
                const error = new Error("Lecture title is invalid");
                error.statusCode = 400;
                throw error;
            }
            lecture.title = req.body.title;
        }

        if (req.body.description !== undefined) {
            if (typeof req.body.description !== "string" || req.body.description.length > 20000) {
                const error = new Error("Lecture description is invalid");
                error.statusCode = 400;
                throw error;
            }
            lecture.description = req.body.description;
        }

        if (req.body.duration !== undefined) {
            if (typeof req.body.duration !== "string" || req.body.duration.length > 20) {
                const error = new Error("Lecture duration is invalid");
                error.statusCode = 400;
                throw error;
            }
            lecture.duration = req.body.duration;
        }

        if (req.body.order !== undefined) {
            const order = Number(req.body.order);
            if (!Number.isInteger(order) || order < 1) {
                const error = new Error("Lecture order must be a positive whole number");
                error.statusCode = 400;
                throw error;
            }
            lecture.order = order;
        }

        if (req.body.status !== undefined) {
            if (!["draft", "review", "published"].includes(req.body.status)) {
                const error = new Error("Invalid lecture status");
                error.statusCode = 400;
                throw error;
            }
            lecture.status = req.body.status;
        }

        // 🔥 Update Video
        if (req.uploadedFiles?.video) {

            oldVideo = lecture.video;

            lecture.video = req.uploadedFiles.video;
        }

        // 🔥 Update Thumbnail
        if (req.uploadedFiles?.thumbnail) {

            oldThumbnail = lecture.thumbnail;

            lecture.thumbnail = req.uploadedFiles.thumbnail;
        }

        // if (req.body.isPreview !== undefined) {
        //     lecture.isPreview = req.body.isPreview === "true";
        // }

        // if (req.body.releaseDate !== undefined) {
        //     lecture.releaseDate = req.body.releaseDate;
        // }

        //-------------------------------Update Materials------------------------------

        function parseJsonField(value, fieldName) {
            let parsed;
            try {
                parsed = JSON.parse(value || "[]");
            } catch {
                const error = new Error(`Invalid JSON in ${fieldName}`);
                error.statusCode = 400;
                throw error;
            }
            if (!Array.isArray(parsed)) {
                const error = new Error(`${fieldName} must be an array`);
                error.statusCode = 400;
                throw error;
            }
            return parsed;
        }

        //1. Delete OLD/removed materials
        const deletedMaterialIds = parseJsonField(
            req.body.deletedMaterialIds,
            "deletedMaterialIds"
        );

        for (const materialId of deletedMaterialIds) {

            const material = lecture.materials.id(materialId);

            if (!material) continue;

            if (material.public_id) {
                assetsToDelete.materials.push({
                    public_id: material.public_id,
                    resource_type: "raw",
                });
            }

            // Remove from the lecture document (in memory)
            material.deleteOne();
        }

        //2. update existing materials titles
        const existingMaterials = parseJsonField(
            req.body.existingMaterials,
            "existingMaterials"
        );

        for (const updatedMaterial of existingMaterials) {
            if (!updatedMaterial || typeof updatedMaterial._id !== "string" ||
                typeof updatedMaterial.title !== "string" || updatedMaterial.title.length > 200) {
                const error = new Error("Existing material metadata is invalid");
                error.statusCode = 400;
                throw error;
            }

            const material = lecture.materials.id(
                updatedMaterial._id
            );

            if (!material) continue;

            material.title = updatedMaterial.title;
        }

        //3. add new maetrials 
        const newMaterials = parseJsonField(
            req.body.newMaterials,
            "newMaterials"
        );

        const uploadedMaterials =
            req.uploadedFiles?.materials || [];

        if (newMaterials.length !== uploadedMaterials.length) {
            const error = new Error(
                "Materials metadata and uploaded files do not match."
            );

            error.statusCode = 400;

            throw error;
        }

        for (let i = 0; i < newMaterials.length; i++) {
            if (!newMaterials[i] || (newMaterials[i].title !== undefined &&
                (typeof newMaterials[i].title !== "string" || newMaterials[i].title.length > 200))) {
                const error = new Error("New material metadata is invalid");
                error.statusCode = 400;
                throw error;
            }

            lecture.materials.push({

                title: newMaterials[i].title,

                url: uploadedMaterials[i].url,

                public_id: uploadedMaterials[i].public_id,

            });

        }


        // --------------------------------update PracticeSheet-------------------------------

        // Keep reference to old practice sheet


        if (req.uploadedFiles?.practiceSheet) {

            oldPracticeSheet = lecture.practiceSheet;

            // Replace with newly uploaded practice sheet
            lecture.practiceSheet = req.uploadedFiles.practiceSheet;
        }


        await lecture.save();
        lectureSaved = true;
        //----------------------------delete old assets--------------------------------------
        // Delete old video after successful save
        if (oldVideo?.public_id) {

            await deleteCloudinaryAssets({
                video: oldVideo,
            });

        }

        // Delete old thumbnail after successful save
        if (oldThumbnail?.public_id) {

            await deleteCloudinaryAssets({
                thumbnail: oldThumbnail,
            });

        }



        // Delete old practice sheet after successful save
        if (oldPracticeSheet?.public_id) {

            await deleteCloudinaryAssets({
                practiceSheet: {
                    public_id: oldPracticeSheet.public_id,
                    resource_type: "raw",
                },
            });

        }
        await deleteCloudinaryAssets(assetsToDelete);

        return res.status(200).json({
            message: "Lecture updated successfully",
            lecture,
        });

    } catch (err) {



        if (!lectureSaved && req.uploadedFiles) {

            try {
                await deleteCloudinaryAssets(req.uploadedFiles);
            } catch (rollbackError) {
                console.error("Rollback failed:", rollbackError);
            }

        }



        return res.status(err.statusCode || 500).json({
            message: err.statusCode ? err.message : "Failed to update lecture",
        });

    }
}

module.exports = { updateLecture };