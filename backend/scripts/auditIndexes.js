const path = require("path");
require("dotenv").config({
    path: path.join(__dirname, "..", ".env"),
    quiet: true,
});

const mongoose = require("mongoose");
const {
    usermodel,
    channelmodel,
    purchasemodel,
    progressmodel,
} = require("../db");

const checks = [
    {
        model: usermodel,
        index: "users.email (raw unique index)",
        key: "$email",
    },
    {
        model: usermodel,
        index: "users.email (normalized application check)",
        key: { $toLower: { $trim: { input: "$email" } } },
        match: { email: { $type: "string" } },
    },
    {
        model: channelmodel,
        index: "channels.slug",
        key: "$slug",
    },
    {
        model: channelmodel,
        index: "channels.owner",
        key: "$owner",
    },
    {
        model: purchasemodel,
        index: "purchases.student_course",
        key: { student: "$student", course: "$course" },
    },
    {
        model: progressmodel,
        index: "progress.student_course",
        key: { student: "$student", course: "$course" },
    },
];

async function findConflicts({ model, index, key, match }) {
    const pipeline = [];
    if (match) pipeline.push({ $match: match });
    pipeline.push(
        {
            $group: {
                _id: key,
                documentIds: { $push: "$_id" },
                count: { $sum: 1 },
            },
        },
        { $match: { count: { $gt: 1 } } },
        { $project: { _id: 0, documentIds: 1 } }
    );

    const groups = await model.aggregate(pipeline).exec();
    return {
        index,
        collection: model.collection.name,
        duplicateGroups: groups.map((group) => ({
            documentIds: group.documentIds.map(String),
        })),
    };
}

async function auditIndexes() {
    if (!process.env.MONGO_URL) {
        throw new Error("MONGO_URL must be set");
    }

    await mongoose.connect(process.env.MONGO_URL);
    const results = await Promise.all(checks.map(findConflicts));
    console.log(JSON.stringify({
        readOnly: true,
        results,
    }, null, 2));
}

auditIndexes()
    .catch((error) => {
        const code = error.code ? `, code ${error.code}` : "";
        console.error(`Index audit failed (${error.name || "Error"}${code}). No database writes were attempted.`);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
