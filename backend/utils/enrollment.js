async function createEnrollment({ purchaseModel, progressModel, studentId, courseId }) {
    const purchase = await purchaseModel.create({
        student: studentId,
        course: courseId,
    });

    try {
        await progressModel.findOneAndUpdate(
            { student: studentId, course: courseId },
            { $setOnInsert: { student: studentId, course: courseId } },
            { returnDocument: "after", upsert: true }
        );
    } catch (error) {
        await purchaseModel.deleteOne({ _id: purchase._id }).catch((rollbackError) => {
            console.error("Purchase rollback failed", rollbackError);
        });
        throw error;
    }

    return purchase;
}

module.exports = { createEnrollment };
