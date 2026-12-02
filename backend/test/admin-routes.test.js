const test = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../index");

test("admin signup is disabled and public signup cannot create an administrator", async (t) => {
    const server = createApp().listen(0);
    t.after(() => new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
    }));

    await new Promise((resolve) => server.once("listening", resolve));
    const origin = `http://127.0.0.1:${server.address().port}`;

    const adminSignup = await fetch(`${origin}/admin/signup`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "admin@example.com", password: "example-password" }),
    });
    assert.equal(adminSignup.status, 410);

    const publicSignup = await fetch(`${origin}/user/signup`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            email: "admin@example.com",
            password: "example-password",
            firstname: "Admin",
            lastname: "User",
            role: "admin",
        }),
    });
    assert.equal(publicSignup.status, 400);
});
