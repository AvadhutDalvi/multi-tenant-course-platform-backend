const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { createAuthMiddleware, roleMiddleware } = require("../middleware/auth");
const { verifyAuthToken } = require("../tokens");

const config = {
    jwtSecret: "a-test-secret-that-is-long-enough-for-tests",
    jwtIssuer: "test-issuer",
    jwtAudience: "test-audience",
};
const userId = new mongoose.Types.ObjectId();

function issueToken(claims = {}, options = {}) {
    return jwt.sign(
        { id: userId.toString(), role: "admin", ...claims },
        config.jwtSecret,
        {
            subject: userId.toString(),
            issuer: config.jwtIssuer,
            audience: config.jwtAudience,
            expiresIn: "5m",
            ...options,
        }
    );
}

function responseDouble() {
    return {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
    };
}

function authFor(user) {
    return createAuthMiddleware({
        verifyToken: (token) => verifyAuthToken(token, config),
        userModel: {
            findById(id) {
                assert.equal(id, userId.toString());
                return {
                    select() {
                        return { lean: async () => user };
                    },
                };
            },
        },
    });
}

test("JWT verification enforces issuer, audience, and expiration", () => {
    assert.equal(verifyAuthToken(issueToken(), config).sub, userId.toString());
    assert.throws(() => verifyAuthToken(
        issueToken({}, { expiresIn: -1 }),
        config
    ));
    assert.throws(() => verifyAuthToken(
        issueToken({}, { issuer: "other-issuer" }),
        config
    ));
});

test("auth middleware rejects missing and invalid bearer tokens", async () => {
    const middleware = authFor({ _id: userId, role: "student", firstname: "Sam" });

    for (const authorization of [undefined, "token-value", "Basic token-value"]) {
        const req = { headers: { authorization } };
        const res = responseDouble();
        await middleware(req, res, () => assert.fail("next should not be called"));
        assert.equal(res.statusCode, 401);
    }

    const req = { headers: { authorization: `Bearer ${issueToken()}.invalid` } };
    const res = responseDouble();
    await middleware(req, res, () => assert.fail("next should not be called"));
    assert.equal(res.statusCode, 401);
});

test("database role is authoritative over the role embedded in a token", async () => {
    const middleware = authFor({
        _id: userId,
        role: "student",
        firstname: "Sam",
    });
    const req = { headers: { authorization: `Bearer ${issueToken()}` } };
    const res = responseDouble();
    let nextCalled = false;

    await middleware(req, res, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.user.role, "student");
    assert.equal(req.user.id, userId.toString());
});

test("role middleware differentiates missing and insufficient access", () => {
    const middleware = roleMiddleware("admin");
    const unauthenticated = responseDouble();
    middleware({}, unauthenticated, () => assert.fail("next should not be called"));
    assert.equal(unauthenticated.statusCode, 401);

    const forbidden = responseDouble();
    middleware({ user: { role: "student" } }, forbidden, () => assert.fail("next should not be called"));
    assert.equal(forbidden.statusCode, 403);

    let nextCalled = false;
    middleware({ user: { role: "admin" } }, responseDouble(), () => {
        nextCalled = true;
    });
    assert.equal(nextCalled, true);
});
