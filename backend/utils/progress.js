function getProgressCounts(progress, lectures) {
    const lectureIds = new Set(lectures.map((lecture) => lecture._id.toString()));
    const completed = new Set(
        (progress.completedLectures || [])
            .map((id) => id.toString())
            .filter((id) => lectureIds.has(id))
    );
    const total = lectures.length;

    return {
        completed: completed.size,
        total,
        percentage: total === 0 ? 0 : Math.round((completed.size / total) * 100),
    };
}

module.exports = { getProgressCounts };
