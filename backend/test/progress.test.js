const test = require("node:test");
const assert = require("node:assert/strict");
const { getProgressCounts } = require("../utils/progress");

test("progress counts only unique completed lectures in the current course set", () => {
    const progress = {
        completedLectures: ["lecture-1", "lecture-1", "deleted-lecture"],
    };
    const lectures = [
        { _id: "lecture-1" },
        { _id: "lecture-2" },
    ];

    assert.deepEqual(getProgressCounts(progress, lectures), {
        completed: 1,
        total: 2,
        percentage: 50,
    });
});

test("empty lecture sets have zero progress", () => {
    assert.deepEqual(getProgressCounts({ completedLectures: ["old-id"] }, []), {
        completed: 0,
        total: 0,
        percentage: 0,
    });
});
