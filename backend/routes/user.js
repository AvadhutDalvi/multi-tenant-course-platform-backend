const { Router } = require("express");
const { z } = require("zod");
const bcrypt = require("bcryptjs");
const { usermodel } = require("../db");
const { authMiddleware } = require("../middleware/auth");
const { signAuthToken } = require("../tokens");

const UserRouter = Router();

const signupSchema = z.object({
    email: z.string().trim().email().max(254),
    password: z.string().min(8).max(128)
        .refine((password) => Buffer.byteLength(password, "utf8") <= 72),
    firstname: z.string().trim().min(2).max(50),
    lastname: z.string().trim().min(2).max(50),
    role: z.enum(["student", "educator"]).optional(),
});

UserRouter.post("/signup", async (req, res) => {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: "Invalid input" });
    }

    const { email, password, firstname, lastname, role = "student" } = parsed.data;
    try {
        const existing = await usermodel.findOne({ email: email.toLowerCase() })
            .collation({ locale: "en", strength: 2 })
            .select("_id");
        if (existing) {
            return res.status(409).json({ message: "An account with this email already exists" });
        }

        const user = await usermodel.create({
            email: email.toLowerCase(),
            password: await bcrypt.hash(password, 12),
            firstname,
            lastname,
            role,
        });

        return res.status(201).json({
            message: "User signup successful",
            user: {
                id: user._id.toString(),
                email: user.email,
                firstname: user.firstname,
                lastname: user.lastname,
                role: user.role,
            },
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "An account with this email already exists" });
        }
        throw error;
    }
});

UserRouter.post("/login", async (req, res) => {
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
    }).collation({ locale: "en", strength: 2 });
    const passwordMatches = user
        ? await bcrypt.compare(credentials.data.password, user.password)
        : false;

    if (!passwordMatches) {
        return res.status(401).json({ message: "Invalid email or password" });
    }

    return res.json({ token: signAuthToken(user) });
});

UserRouter.get("/me", authMiddleware, async (req, res) => {
    const user = await usermodel.findById(req.user.id)
        .select("_id email firstname lastname role createdAt")
        .lean();
    if (!user) {
        return res.status(401).json({ message: "User no longer exists" });
    }
    return res.json({ user });
});

module.exports = { UserRouter };
