const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { coursemodel, channelmodel, lecturemodel } = require("../db");
const { requireCourseOwner, requireLectureOwner } = require("../middleware/auth");

function responseDouble() {
    return {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
    };
}

test("course owner middleware denies an educator who does not own the channel", async () => {
    const courseId = new mongoose.Types.ObjectId();
    const channelId = new mongoose.Types.ObjectId();
    const originalCourseFind = coursemodel.findById;
    const originalChannelFind = channelmodel.findById;
    coursemodel.findById = async () => ({ _id: courseId, channel: channelId });
    channelmodel.findById = () => ({
        lean: async () => ({ _id: channelId, owner: new mongoose.Types.ObjectId() }),
    });

    try {
        const req = {
            params: { courseId: courseId.toString() },
            user: { id: new mongoose.Types.ObjectId().toString() },
        };
        const res = responseDouble();
        await requireCourseOwner(req, res, () => assert.fail("next should not be called"));
        assert.equal(res.statusCode, 403);
    } finally {
        coursemodel.findById = originalCourseFind;
        channelmodel.findById = originalChannelFind;
    }
});

test("course owner middleware permits only the educator who owns the channel", async () => {
    const courseId = new mongoose.Types.ObjectId();
    const channelId = new mongoose.Types.ObjectId();
    const ownerId = new mongoose.Types.ObjectId();
    const originalCourseFind = coursemodel.findById;
    const originalChannelFind = channelmodel.findById;
    const course = { _id: courseId, channel: channelId };
    const channel = { _id: channelId, owner: ownerId };
    coursemodel.findById = async () => course;
    channelmodel.findById = () => ({ lean: async () => channel });

    try {
        const req = {
            params: { courseId: courseId.toString() },
            user: { id: ownerId.toString() },
        };
        let nextCalled = false;
        await requireCourseOwner(req, responseDouble(), () => {
            nextCalled = true;
        });
        assert.equal(nextCalled, true);
        assert.equal(req.course, course);
    } finally {
        coursemodel.findById = originalCourseFind;
        channelmodel.findById = originalChannelFind;
    }
});

test("lecture owner middleware denies an educator who does not own its course", async () => {
    const lectureId = new mongoose.Types.ObjectId();
    const courseId = new mongoose.Types.ObjectId();
    const channelId = new mongoose.Types.ObjectId();
    const originalLectureFind = lecturemodel.findById;
    const originalCourseFind = coursemodel.findById;
    const originalChannelFind = channelmodel.findById;
    lecturemodel.findById = async () => ({ _id: lectureId, course: courseId });
    coursemodel.findById = async () => ({ _id: courseId, channel: channelId });
    channelmodel.findById = () => ({
        lean: async () => ({ _id: channelId, owner: new mongoose.Types.ObjectId() }),
    });

    try {
        const req = {
            params: { lectureId: lectureId.toString() },
            user: { id: new mongoose.Types.ObjectId().toString() },
        };
        const res = responseDouble();
        await requireLectureOwner(req, res, () => assert.fail("next should not be called"));
        assert.equal(res.statusCode, 403);
    } finally {
        lecturemodel.findById = originalLectureFind;
        coursemodel.findById = originalCourseFind;
        channelmodel.findById = originalChannelFind;
    }
});
