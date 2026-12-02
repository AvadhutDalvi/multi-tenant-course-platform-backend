const path = require("path");
require("dotenv").config({
    path: path.join(__dirname, "..", ".env"),
    quiet: true,
});

const crypto = require("crypto");
const { once } = require("events");
const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");
const {
    E2E_DATABASE_NAME,
    validateE2EDatabaseUri,
} = require("../utils/e2eDatabase");

const mongoUri = validateE2EDatabaseUri(process.env.MONGO_URL);
process.env.JWT_SECRET = crypto.randomBytes(48).toString("base64url");
process.env.JWT_ISSUER = "course-platform-e2e";
process.env.JWT_AUDIENCE = "course-platform-e2e";

const mongoose = require("mongoose");
const {
    usermodel,
    channelmodel,
    coursemodel,
    purchasemodel,
    lecturemodel,
    progressmodel,
} = require("../db");
const cloudinary = require("../cloudinary");

const runId = crypto.randomUUID();
const educatorEmail = `e2e-educator-${runId}@example.invalid`;
const studentEmail = `e2e-student-${runId}@example.invalid`;
const outsiderEmail = `e2e-outsider-${runId}@example.invalid`;
const testEmails = [educatorEmail, studentEmail, outsiderEmail];
const testPassword = `e2e-${crypto.randomBytes(24).toString("hex")}`;
const accountIds = {};
let courseId;
let lectureId;
let server;
let origin;
let cleanupAllowed = false;
let originalCloudinaryUpload;
let originalCloudinaryDestroy;
let educatorToken;
let studentToken;
let outsiderToken;

async function request(route, { method = "GET", token, json, form } = {}) {
    const headers = {};
    if (token) headers.authorization = `Bearer ${token}`;
    if (json !== undefined) headers["content-type"] = "application/json";

    const response = await fetch(`${origin}${route}`, {
        method,
        headers,
        body: form || (json === undefined ? undefined : JSON.stringify(json)),
    });
    const text = await response.text();
    let payload = {};
    try {
        payload = text ? JSON.parse(text) : {};
    } catch {
        payload = { unparsedResponse: true };
    }
    return { status: response.status, payload };
}

function lectureForm(fields, includeVideo) {
    const form = new FormData();
    for (const [name, value] of Object.entries(fields)) {
        form.append(name, String(value));
    }
    if (includeVideo) {
        form.append(
            "video",
            new Blob(["e2e mock video"], { type: "video/mp4" }),
            "e2e-video.mp4"
        );
    }
    return form;
}

function installExternalServiceMocks() {
    originalCloudinaryUpload = cloudinary.uploader.upload;
    originalCloudinaryDestroy = cloudinary.uploader.destroy;
    cloudinary.uploader.upload = async () => {
        const id = `e2e-${crypto.randomUUID()}`;
        return {
            secure_url: `https://media.example.invalid/${id}`,
            public_id: id,
        };
    };
    cloudinary.uploader.destroy = async () => ({ result: "ok" });
}

async function cleanupTestData() {
    const cleanupErrors = [];
    const testUsers = await usermodel.find({ email: { $in: testEmails } })
        .select("_id email")
        .lean();
    const userIds = testUsers.map((user) => user._id);
    const channels = userIds.length
        ? await channelmodel.find({ owner: { $in: userIds } }).select("_id owner").lean()
        : [];
    const channelIds = channels.map((channel) => channel._id);
    const courses = channelIds.length
        ? await coursemodel.find({ channel: { $in: channelIds } }).select("_id channel").lean()
        : [];
    const courseIds = courses.map((course) => course._id);

    const cleanupSteps = [
        ["progress", () => userIds.length && courseIds.length
            ? progressmodel.deleteMany({ student: { $in: userIds }, course: { $in: courseIds } })
            : null],
        ["purchases", () => userIds.length && courseIds.length
            ? purchasemodel.deleteMany({ student: { $in: userIds }, course: { $in: courseIds } })
            : null],
        ["lectures", () => courseIds.length
            ? lecturemodel.deleteMany({ course: { $in: courseIds } })
            : null],
        ["courses", () => courses.length
            ? coursemodel.deleteMany({
                _id: { $in: courses.map((course) => course._id) },
                channel: { $in: channelIds },
            })
            : null],
        ["channels", () => channels.length
            ? channelmodel.deleteMany({
                _id: { $in: channels.map((channel) => channel._id) },
                owner: { $in: userIds },
            })
            : null],
        ["users", () => testUsers.length
            ? usermodel.deleteMany({
                _id: { $in: userIds },
                email: { $in: testEmails },
            })
            : null],
    ];

    for (const [name, cleanup] of cleanupSteps) {
        try {
            await cleanup();
        } catch (error) {
            cleanupErrors.push(`${name}:${error.name || "Error"}`);
        }
    }
    try {
        const [remainingUsers, remainingChannels, remainingCourses, remainingLectures, remainingPurchases, remainingProgress] =
            await Promise.all([
                usermodel.countDocuments({ email: { $in: testEmails } }),
                userIds.length ? channelmodel.countDocuments({ owner: { $in: userIds } }) : 0,
                channelIds.length ? coursemodel.countDocuments({ channel: { $in: channelIds } }) : 0,
                courseIds.length ? lecturemodel.countDocuments({ course: { $in: courseIds } }) : 0,
                userIds.length && courseIds.length
                    ? purchasemodel.countDocuments({ student: { $in: userIds }, course: { $in: courseIds } })
                    : 0,
                userIds.length && courseIds.length
                    ? progressmodel.countDocuments({ student: { $in: userIds }, course: { $in: courseIds } })
                    : 0,
            ]);
        if ([remainingUsers, remainingChannels, remainingCourses, remainingLectures, remainingPurchases, remainingProgress]
            .some((count) => count > 0)) {
            cleanupErrors.push("test-owned records remain after cleanup");
        }
    } catch (error) {
        cleanupErrors.push(`cleanup verification:${error.name || "Error"}`);
    }
    if (cleanupErrors.length) {
        throw new Error(`Test-data cleanup failed for ${cleanupErrors.join(", ")}`);
    }
}

before(async () => {
    await mongoose.connect(mongoUri, {
        dbName: E2E_DATABASE_NAME,
        autoIndex: false,
        serverSelectionTimeoutMS: 15000,
    });
    if (mongoose.connection.name !== E2E_DATABASE_NAME) {
        await mongoose.disconnect();
        throw new Error("E2E tests aborted because the effective database is not the disposable test database");
    }

    for (const email of testEmails) {
        if (await usermodel.exists({ email })) {
            throw new Error("E2E test email collision; refusing to reuse existing data");
        }
    }
    cleanupAllowed = true;

    installExternalServiceMocks();
    const { createApp } = require("../index");
    server = createApp().listen(0, "127.0.0.1");
    await once(server, "listening");
    origin = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    const errors = [];
    if (server) {
        try {
            await new Promise((resolve, reject) => {
                server.close((error) => error ? reject(error) : resolve());
            });
        } catch (error) {
            errors.push(`server:${error.name || "Error"}`);
        }
    }
    if (cleanupAllowed && mongoose.connection.readyState === 1) {
        try {
            await cleanupTestData();
        } catch (error) {
            errors.push(error.message);
        }
    }
    if (originalCloudinaryUpload) cloudinary.uploader.upload = originalCloudinaryUpload;
    if (originalCloudinaryDestroy) cloudinary.uploader.destroy = originalCloudinaryDestroy;
    await mongoose.disconnect();
    if (errors.length) throw new Error(errors.join("; "));
});

test("course-platform API end-to-end workflows", async (t) => {
    await t.test("rejects invalid registration and public admin registration", async () => {
        const invalidSignup = await request("/user/signup", {
            method: "POST",
            json: { email: "not-an-email", password: "short", firstname: "E2E", lastname: "Invalid" },
        });
        assert.equal(invalidSignup.status, 400);

        const roleEscalation = await request("/user/signup", {
            method: "POST",
            json: {
                email: `e2e-admin-${runId}@example.invalid`,
                password: testPassword,
                firstname: "E2E",
                lastname: "Admin",
                role: "admin",
            },
        });
        assert.equal(roleEscalation.status, 400);

        const adminSignup = await request("/admin/signup", {
            method: "POST",
            json: { email: `e2e-admin-${runId}@example.invalid`, password: testPassword },
        });
        assert.equal(adminSignup.status, 410);
    });

    await t.test("registers student and educator test accounts", async () => {
        const educator = await request("/user/signup", {
            method: "POST",
            json: { email: educatorEmail, password: testPassword, firstname: "E2E", lastname: "Educator", role: "educator" },
        });
        assert.equal(educator.status, 201);
        assert.equal(educator.payload.user.role, "educator");
        accountIds.educator = educator.payload.user.id;

        const student = await request("/user/signup", {
            method: "POST",
            json: { email: studentEmail, password: testPassword, firstname: "E2E", lastname: "Student", role: "student" },
        });
        assert.equal(student.status, 201);
        assert.equal(student.payload.user.role, "student");
        accountIds.student = student.payload.user.id;

        const duplicateSignup = await request("/user/signup", {
            method: "POST",
            json: { email: educatorEmail, password: testPassword, firstname: "E2E", lastname: "Educator", role: "educator" },
        });
        assert.equal(duplicateSignup.status, 409);

        const outsider = await request("/user/signup", {
            method: "POST",
            json: { email: outsiderEmail, password: testPassword, firstname: "E2E", lastname: "Outsider", role: "educator" },
        });
        assert.equal(outsider.status, 201);
        accountIds.outsider = outsider.payload.user.id;
    });

    await t.test("authenticates accounts and rejects invalid credentials", async () => {
        const badLogin = await request("/user/login", {
            method: "POST",
            json: { email: studentEmail, password: `${testPassword}-wrong` },
        });
        assert.equal(badLogin.status, 401);

        const educatorLogin = await request("/user/login", {
            method: "POST",
            json: { email: educatorEmail, password: testPassword },
        });
        assert.equal(educatorLogin.status, 200);
        assert.equal(typeof educatorLogin.payload.token, "string");
        educatorToken = educatorLogin.payload.token;

        const studentLogin = await request("/user/login", {
            method: "POST",
            json: { email: studentEmail, password: testPassword },
        });
        assert.equal(studentLogin.status, 200);
        studentToken = studentLogin.payload.token;

        const outsiderLogin = await request("/user/login", {
            method: "POST",
            json: { email: outsiderEmail, password: testPassword },
        });
        assert.equal(outsiderLogin.status, 200);
        outsiderToken = outsiderLogin.payload.token;

        const invalidIdentity = await request("/user/me", {
            token: `${studentToken}.tampered`,
        });
        assert.equal(invalidIdentity.status, 401);

        const currentUser = await request("/user/me", { token: studentToken });
        assert.equal(currentUser.status, 200);
        assert.equal(currentUser.payload.user.role, "student");
    });

    await t.test("enforces authentication and role boundaries", async (t) => {
        if (!educatorToken || !studentToken) {
            t.skip("account registration or login prerequisite failed");
            return;
        }
        assert.equal((await request("/course/creator")).status, 401);
        assert.equal((await request("/course/creator", { token: studentToken })).status, 403);
        assert.equal((await request("/course/enrolled", { token: educatorToken })).status, 403);
        assert.equal((await request("/course/creator", {
            token: `${educatorToken}.tampered`,
        })).status, 401);
    });

    await t.test("creates an educator channel and course with validation", async (t) => {
        if (!educatorToken || !studentToken || !outsiderToken) {
            t.skip("account registration or login prerequisite failed");
            return;
        }
        const invalidChannel = await request("/channel", {
            method: "POST",
            token: educatorToken,
            json: { name: "" },
        });
        assert.equal(invalidChannel.status, 400);

        const channel = await request("/channel", {
            method: "POST",
            token: educatorToken,
            json: { name: `E2E Channel ${runId}`, description: "Disposable E2E fixture" },
        });
        assert.equal(channel.status, 201);

        const duplicateChannel = await request("/channel", {
            method: "POST",
            token: educatorToken,
            json: { name: `E2E Duplicate ${runId}` },
        });
        assert.equal(duplicateChannel.status, 400);

        const invalidCourse = await request("/course/create", {
            method: "POST",
            token: educatorToken,
            json: { title: "Invalid E2E course", price: -1 },
        });
        assert.equal(invalidCourse.status, 400);

        const courseForm = new FormData();
        courseForm.append("title", `E2E Course ${runId}`);
        courseForm.append("description", "Disposable E2E fixture");
        courseForm.append("price", "19");
        courseForm.append(
            "image",
            new Blob(["e2e course cover"], { type: "image/png" }),
            "e2e-course-cover.png"
        );
        const course = await request("/course/create", {
            method: "POST",
            token: educatorToken,
            form: courseForm,
        });
        assert.equal(course.status, 201);
        courseId = course.payload.courseId;
        const storedCourse = await coursemodel.findById(courseId).lean();
        assert.equal(storedCourse.status, "draft");
        assert.equal(storedCourse.image.startsWith("https://media.example.invalid/"), true);

        const creatorCourses = await request("/course/creator", { token: educatorToken });
        assert.equal(creatorCourses.status, 200);
        assert.equal(
            creatorCourses.payload.courses.find((item) => item._id === courseId).image,
            storedCourse.image
        );

        const draftPurchase = await request("/course/purchase", {
            method: "POST",
            token: studentToken,
            json: { courseId },
        });
        assert.equal(draftPurchase.status, 403);

        const ownerView = await request(`/course/${courseId}`, { token: educatorToken });
        assert.equal(ownerView.status, 200);
        const nonOwnerView = await request(`/course/${courseId}`, { token: outsiderToken });
        assert.equal(nonOwnerView.status, 403);

        const studentPublish = await request(`/course/${courseId}/publish`, {
            method: "PATCH",
            token: studentToken,
        });
        assert.equal(studentPublish.status, 403);

        const nonOwnerPublish = await request(`/course/${courseId}/publish`, {
            method: "PATCH",
            token: outsiderToken,
        });
        assert.equal(nonOwnerPublish.status, 403);

        const published = await request(`/course/${courseId}/publish`, {
            method: "PATCH",
            token: educatorToken,
        });
        assert.equal(published.status, 200);
        assert.equal(published.payload.course.status, "published");

        const repeatedPublish = await request(`/course/${courseId}/publish`, {
            method: "PATCH",
            token: educatorToken,
        });
        assert.equal(repeatedPublish.status, 200);
        assert.equal(repeatedPublish.payload.course.status, "published");

        const publicCatalog = await request("/course/all");
        assert.equal(publicCatalog.status, 200);
        const publicCourse = publicCatalog.payload.courses.find((item) => item._id === courseId);
        assert.ok(publicCourse);
        assert.equal(publicCourse.status, "published");
    });

    await t.test("creates, validates, updates, and publishes lectures", async (t) => {
        if (!courseId || !educatorToken || !outsiderToken) {
            t.skip("course or account prerequisite failed");
            return;
        }

        const invalidLecture = lectureForm({
            title: "Invalid E2E lecture",
            module: "E2E module",
            order: 0,
            videoUrl: "https://example.invalid/e2e-video.mp4",
        }, false);
        const invalidResult = await request(`/course/${courseId}/lecture`, {
            method: "POST",
            token: educatorToken,
            form: invalidLecture,
        });
        assert.equal(invalidResult.status, 400);

        const createResult = await request(`/course/${courseId}/lecture`, {
            method: "POST",
            token: educatorToken,
            form: lectureForm({
                title: "E2E lecture",
                module: "E2E module",
                duration: "00:20",
            }, true),
        });
        assert.equal(createResult.status, 201);
        lectureId = createResult.payload.lecture._id;
        assert.equal(createResult.payload.lecture.video.url.startsWith("https://media.example.invalid/"), true);

        const forbiddenUpdate = await request(`/course/lecture-update/${lectureId}`, {
            method: "PUT",
            token: outsiderToken,
            json: { title: "Unauthorized update" },
        });
        assert.equal(forbiddenUpdate.status, 403);

        const updatedLecture = await request(`/course/lecture-update/${lectureId}`, {
            method: "PUT",
            token: educatorToken,
            form: lectureForm({
                title: "E2E lecture updated",
                description: "Updated by E2E workflow",
                deletedMaterialIds: "[]",
                existingMaterials: "[]",
                newMaterials: "[]",
            }, false),
        });
        assert.equal(updatedLecture.status, 200);
        assert.equal(updatedLecture.payload.lecture.title, "E2E lecture updated");

        const forbiddenPublish = await request(`/course/lecture/${lectureId}/publish`, {
            method: "PATCH",
            token: outsiderToken,
        });
        assert.equal(forbiddenPublish.status, 403);

        const published = await request(`/course/lecture/${lectureId}/publish`, {
            method: "PATCH",
            token: educatorToken,
        });
        assert.equal(published.status, 200);
        assert.equal(published.payload.lecture.status, "published");
    });

    await t.test("enrolls the student and blocks duplicate purchases", async (t) => {
        if (!courseId || !lectureId || !studentToken) {
            t.skip("published course, lecture, or student prerequisite failed");
            return;
        }

        const notEnrolled = await request(`/course/${courseId}/learn`, { token: studentToken });
        assert.equal(notEnrolled.status, 403);

        const invalidCourseId = await request("/course/purchase", {
            method: "POST",
            token: studentToken,
            json: { courseId: "invalid-id" },
        });
        assert.equal(invalidCourseId.status, 400);

        const purchase = await request("/course/purchase", {
            method: "POST",
            token: studentToken,
            json: { courseId },
        });
        assert.equal(purchase.status, 201);

        const enrolled = await request("/course/enrolled", { token: studentToken });
        assert.equal(enrolled.status, 200);
        const enrolledCourse = enrolled.payload.courses.find((course) => course._id === courseId);
        assert.ok(enrolledCourse);
        assert.equal(enrolledCourse.image.startsWith("https://media.example.invalid/"), true);

        const duplicatePurchase = await request("/course/purchase", {
            method: "POST",
            token: studentToken,
            json: { courseId },
        });
        assert.equal(duplicatePurchase.status, 409);

        const purchaseCount = await purchasemodel.countDocuments({
            student: accountIds.student,
            course: courseId,
        });
        assert.equal(purchaseCount, 1);
    });

    await t.test("tracks progress and makes completion idempotent", async (t) => {
        if (!courseId || !lectureId || !studentToken) {
            t.skip("published course, lecture, or student prerequisite failed");
            return;
        }

        const initialProgress = await request(`/course/${courseId}/progress`, { token: studentToken });
        assert.equal(initialProgress.status, 200);
        assert.equal(initialProgress.payload.totalLectures, 1);
        assert.equal(initialProgress.payload.percentage, 0);

        const completion = await request(`/course/${courseId}/lecture/${lectureId}/complete`, {
            method: "POST",
            token: studentToken,
        });
        assert.equal(completion.status, 200);
        assert.equal(completion.payload.percentage, 100);

        const repeatedCompletion = await request(`/course/${courseId}/lecture/${lectureId}/complete`, {
            method: "POST",
            token: studentToken,
        });
        assert.equal(repeatedCompletion.status, 200);
        assert.match(repeatedCompletion.payload.message, /already completed/i);

        const learned = await request(`/course/${courseId}/learn`, { token: studentToken });
        assert.equal(learned.status, 200);
        assert.equal(learned.payload.stats.completedCount, 1);
        assert.equal(learned.payload.progress.percentage, 100);

        const progress = await progressmodel.findOne({
            student: accountIds.student,
            course: courseId,
        }).lean();
        assert.equal(progress.completedLectures.length, 1);
    });

    await t.test("deletes only an owned test lecture", async (t) => {
        if (!courseId || !lectureId || !educatorToken || !outsiderToken) {
            t.skip("lecture or educator prerequisite failed");
            return;
        }

        const forbiddenDelete = await request(`/course/${courseId}/lecture/${lectureId}`, {
            method: "DELETE",
            token: outsiderToken,
        });
        assert.equal(forbiddenDelete.status, 403);

        const deletion = await request(`/course/${courseId}/lecture/${lectureId}`, {
            method: "DELETE",
            token: educatorToken,
        });
        assert.equal(deletion.status, 200);
        assert.equal(await lecturemodel.exists({ _id: lectureId, course: courseId }), null);
    });
});
