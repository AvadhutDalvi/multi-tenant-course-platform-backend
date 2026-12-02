const { ConnectionString } = require("mongodb-connection-string-url");

const E2E_DATABASE_NAME = "course-app-e2e-test";
const ORIGINAL_DATABASE_NAME = "course-app";

function validateE2EDatabaseUri(uri) {
    if (typeof uri !== "string" || !uri) {
        throw new Error("E2E tests require MONGO_URL to be configured");
    }

    let parsed;
    try {
        parsed = new ConnectionString(uri);
    } catch {
        throw new Error("E2E tests require a valid MongoDB connection string");
    }

    const pathDatabase = decodeURIComponent(parsed.pathname.replace(/^\/+/, ""));
    const queryDatabase = parsed.searchParams.get("dbName");
    const authSource = parsed.searchParams.get("authSource");

    if (
        pathDatabase !== E2E_DATABASE_NAME ||
        (queryDatabase && queryDatabase !== E2E_DATABASE_NAME) ||
        authSource === ORIGINAL_DATABASE_NAME
    ) {
        throw new Error(`E2E tests may connect only to ${E2E_DATABASE_NAME}`);
    }

    return uri;
}

module.exports = { E2E_DATABASE_NAME, validateE2EDatabaseUri };
