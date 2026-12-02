const test = require("node:test");
const assert = require("node:assert/strict");
const { E2E_DATABASE_NAME, validateE2EDatabaseUri } = require("../utils/e2eDatabase");

function uri(database, options = "") {
    return `mongodb://e2e-user:e2e-password@127.0.0.1:27017/${database}${options}`;
}

test("E2E URI validation accepts only the disposable database", () => {
    const testUri = uri(E2E_DATABASE_NAME);
    assert.equal(validateE2EDatabaseUri(testUri), testUri);
});

test("E2E URI validation refuses the original database and database overrides", () => {
    assert.throws(() => validateE2EDatabaseUri(uri("course-app")), /only to course-app-e2e-test/);
    assert.throws(() => validateE2EDatabaseUri(uri(E2E_DATABASE_NAME, "?dbName=course-app")), /only to course-app-e2e-test/);
    assert.throws(() => validateE2EDatabaseUri(uri(E2E_DATABASE_NAME, "?authSource=course-app")), /only to course-app-e2e-test/);
    assert.throws(() => validateE2EDatabaseUri("not-a-mongodb-uri"), /valid MongoDB connection string/);
});
