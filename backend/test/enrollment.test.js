const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnrollment } = require("../utils/enrollment");

test("enrollment creates progress after a purchase", async () => {
    const calls = [];
    const purchase = { _id: "purchase-id" };
    const result = await createEnrollment({
        studentId: "student-id",
        courseId: "course-id",
        purchaseModel: {
            async create(record) {
                calls.push(["purchase", record]);
                return purchase;
            },
        },
        progressModel: {
            async findOneAndUpdate(filter, update, options) {
                calls.push(["progress", filter, update, options]);
            },
        },
    });

    assert.equal(result, purchase);
    assert.equal(calls[0][0], "purchase");
    assert.equal(calls[1][0], "progress");
});

test("enrollment rolls back the newly created purchase if progress creation fails", async () => {
    const deleted = [];
    const purchase = { _id: "purchase-id" };
    await assert.rejects(createEnrollment({
        studentId: "student-id",
        courseId: "course-id",
        purchaseModel: {
            async create() {
                return purchase;
            },
            async deleteOne(filter) {
                deleted.push(filter);
            },
        },
        progressModel: {
            async findOneAndUpdate() {
                throw new Error("progress write failed");
            },
        },
    }), /progress write failed/);

    assert.deepEqual(deleted, [{ _id: purchase._id }]);
});

test("duplicate purchases fail before creating another progress record", async () => {
    let progressCreated = false;
    const duplicateError = Object.assign(new Error("duplicate key"), { code: 11000 });

    await assert.rejects(createEnrollment({
        studentId: "student-id",
        courseId: "course-id",
        purchaseModel: {
            async create() {
                throw duplicateError;
            },
        },
        progressModel: {
            async findOneAndUpdate() {
                progressCreated = true;
            },
        },
    }), (error) => error.code === 11000);

    assert.equal(progressCreated, false);
});
