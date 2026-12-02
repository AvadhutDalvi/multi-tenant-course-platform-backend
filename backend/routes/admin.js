const { Router } = require("express");
const { z } = require("zod");
const bcrypt = require("bcryptjs");
const { usermodel } = require("../db");
const { signAuthToken } = require("../tokens");

const adminRouter = Router();

adminRouter.post("/signup", (req, res) => {
    return res.status(410).json({
        message: "Public administrator registration is disabled. Use the administrator provisioning script.",
    });
});

adminRouter.post("/login", async (req, res) => {
    const credentials = z.object({
        email: z.string().trim().email().max(254),
        password: z.string().min(1).max(128)
            .refine((password) => Buffer.byteLength(password, "utf8") <= 72),
    }).safeParse(req.body);
    if (!credentials.success) {
        return res.status(400).json({ message: "Invalid email or password" });
    }

    const user = await usermodel.findOne({
        email: credentials.data.email.toLowerCase(),
        role: "admin",
    }).collation({ locale: "en", strength: 2 });
    const passwordMatches = user
        ? await bcrypt.compare(credentials.data.password, user.password)
        : false;
    if (!passwordMatches) {
        return res.status(401).json({ message: "Invalid email or password" });
    }

    return res.json({ token: signAuthToken(user) });
});

module.exports = { adminRouter };
