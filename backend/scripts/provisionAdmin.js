const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { z } = require("zod");
const { usermodel } = require("../db");

async function provisionAdmin() {
    const input = z.object({
        email: z.string().trim().email().max(254),
        password: z.string().min(12).max(128)
            .refine((password) => Buffer.byteLength(password, "utf8") <= 72),
        firstname: z.string().trim().min(2).max(50),
        lastname: z.string().trim().min(2).max(50),
    }).safeParse({
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
        firstname: process.env.ADMIN_FIRSTNAME,
        lastname: process.env.ADMIN_LASTNAME,
    });

    if (!input.success) {
        throw new Error("Set valid ADMIN_EMAIL, ADMIN_PASSWORD (12+ characters), ADMIN_FIRSTNAME and ADMIN_LASTNAME values");
    }
    if (!process.env.MONGO_URL) {
        throw new Error("MONGO_URL must be set");
    }

    await mongoose.connect(process.env.MONGO_URL);
    if (await usermodel.exists({ role: "admin" })) {
        throw new Error("An administrator already exists; refusing to create another");
    }

    const email = input.data.email.toLowerCase();
    if (await usermodel.findOne({ email }).collation({ locale: "en", strength: 2 }).select("_id")) {
        throw new Error("An account already uses this email; no role changes were made");
    }

    await usermodel.create({
        ...input.data,
        email,
        password: await bcrypt.hash(input.data.password, 12),
        role: "admin",
    });
    console.log("The initial administrator account was created.");
}

provisionAdmin()
    .catch((error) => {
        console.error("Administrator provisioning failed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
