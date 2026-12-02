const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const {
    usermodel,
    channelmodel,
    purchasemodel,
    progressmodel,
} = require("../db");

const uniqueKeys = [
    { model: usermodel, fields: ["email"] },
    { model: channelmodel, fields: ["slug"] },
    { model: channelmodel, fields: ["owner"] },
    { model: purchasemodel, fields: ["student", "course"] },
    { model: progressmodel, fields: ["student", "course"] },
];

async function findDuplicates({ model, fields }) {
    const key = Object.fromEntries(fields.map((field) => [field, `$${field}`]));
    const [result] = await model.aggregate([
        { $group: { _id: key, count: { $sum: 1 } } },
        { $match: { count: { $gt: 1 } } },
        { $count: "duplicateGroups" },
    ]);
    return result?.duplicateGroups || 0;
}

async function findNormalizedEmailDuplicates() {
    const [result] = await usermodel.aggregate([
        { $match: { email: { $type: "string" } } },
        {
            $group: {
                _id: { $toLower: { $trim: { input: "$email" } } },
                count: { $sum: 1 },
            },
        },
        { $match: { count: { $gt: 1 } } },
        { $count: "duplicateGroups" },
    ]);
    return result?.duplicateGroups || 0;
}

async function ensureIndexes() {
    if (!process.env.MONGO_URL) {
        throw new Error("MONGO_URL must be set");
    }
    await mongoose.connect(process.env.MONGO_URL);

    const conflicts = [];
    for (const index of uniqueKeys) {
        const duplicateGroups = await findDuplicates(index);
        if (duplicateGroups > 0) {
            conflicts.push(`${index.model.modelName}: ${duplicateGroups} duplicate group(s)`);
        }
    }
    const normalizedEmailDuplicates = await findNormalizedEmailDuplicates();
    if (normalizedEmailDuplicates > 0) {
        conflicts.push(`users: ${normalizedEmailDuplicates} case/whitespace-normalized email duplicate group(s)`);
    }
    if (conflicts.length > 0) {
        throw new Error(`Unique indexes were not created. Resolve these duplicates first: ${conflicts.join("; ")}`);
    }

    for (const model of new Set(uniqueKeys.map((index) => index.model))) {
        await model.createIndexes();
    }
    console.log("All declared unique indexes were created.");
}

ensureIndexes()
    .catch((error) => {
        console.error("Index migration failed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
