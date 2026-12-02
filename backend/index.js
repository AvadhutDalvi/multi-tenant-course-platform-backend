const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { getConfig } = require("./config");
const { CourseRouter } = require("./routes/course");
const { UserRouter } = require("./routes/user");
const { adminRouter } = require("./routes/admin");
const { ChannelRouter, ChannelsListRouter } = require("./routes/channel");
const { cleanupTemporaryUploads } = require("./utils/tempUploads");

mongoose.set("strictPopulate", false);

function createApp() {
    const app = express();
    const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);

    app.use(cors({
        origin(origin, callback) {
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error("Origin is not allowed by CORS"));
        },
    }));
    app.use(express.json({ limit: "1mb" }));

    app.use("/user", UserRouter);
    app.use("/admin", adminRouter);
    app.use("/course", CourseRouter);
    app.use("/channels", ChannelsListRouter);
    app.use("/channel", ChannelRouter);

    app.use((err, req, res, next) => {
        if (res.headersSent) {
            return next(err);
        }
        cleanupTemporaryUploads(req.files || (req.file ? [req.file] : []))
            .catch((cleanupError) => console.error("Temporary upload cleanup failed", cleanupError));
        const status = err.status || err.statusCode || (err.name === "MulterError" ? 400 : 500);
        if (status >= 500) {
            console.error("Request failed", err);
        }
        return res.status(status).json({
            message: status >= 500 ? "Internal server error" : err.message,
        });
    });

    return app;
}

async function startServer() {
    const config = getConfig();
    await mongoose.connect(config.mongoUrl);
    console.log("Connected to database:", mongoose.connection.name);

    const app = createApp();
    return app.listen(config.port, () => {
        console.log(`Server started on port ${config.port}`);
    });
}

if (require.main === module) {
    startServer().catch((error) => {
        console.error("Server startup failed:", error.message);
        console.error(error.stack);
        process.exitCode = 1;
    });
}

module.exports = { createApp, startServer };
