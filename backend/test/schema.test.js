const test = require("node:test");
const assert = require("node:assert/strict");
const {
    usermodel,
    channelmodel,
    coursemodel,
    purchasemodel,
    progressmodel,
    lecturemodel,
} = require("../db");

function hasUniqueIndex(model, expectedKeys) {
    return model.schema.indexes().some(([keys, options]) => (
        options.unique === true &&
        JSON.stringify(keys) === JSON.stringify(expectedKeys)
    ));
}

test("database schemas declare the uniqueness constraints used by workflows", () => {
    assert.equal(hasUniqueIndex(usermodel, { email: 1 }), true);
    assert.equal(hasUniqueIndex(channelmodel, { owner: 1 }), true);
    assert.equal(hasUniqueIndex(purchasemodel, { student: 1, course: 1 }), true);
    assert.equal(hasUniqueIndex(progressmodel, { student: 1, course: 1 }), true);
});

test("price, lecture order, and progress percentage have database validators", () => {
    assert.equal(coursemodel.schema.path("price").options.min, 0);
    assert.equal(lecturemodel.schema.path("order").options.min, 1);
    assert.equal(progressmodel.schema.path("percentage").options.min, 0);
    assert.equal(progressmodel.schema.path("percentage").options.max, 100);
});
