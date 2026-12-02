function required(name) {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}

function getConfig() {
    const jwtSecret = required("JWT_SECRET");
    if (jwtSecret.length < 32) {
        throw new Error("JWT_SECRET must be at least 32 characters long");
    }

    const port = Number(process.env.PORT || 3000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("PORT must be a valid TCP port");
    }

    return {
        mongoUrl: required("MONGO_URL"),
        jwtSecret,
        jwtIssuer: process.env.JWT_ISSUER || "course-platform",
        jwtAudience: process.env.JWT_AUDIENCE || "course-platform-api",
        port,
        corsOrigins: (process.env.CORS_ORIGINS || "http://localhost:5173")
            .split(",")
            .map((origin) => origin.trim())
            .filter(Boolean),
    };
}

module.exports = { getConfig };
