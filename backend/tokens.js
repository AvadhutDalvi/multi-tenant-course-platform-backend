const jwt = require("jsonwebtoken");
const { getConfig } = require("./config");

function signAuthToken(user) {
    const { jwtSecret, jwtIssuer, jwtAudience } = getConfig();
    const id = user._id.toString();

    return jwt.sign(
        {
            id,
            role: user.role,
            name: user.firstname,
        },
        jwtSecret,
        {
            subject: id,
            expiresIn: "7d",
            issuer: jwtIssuer,
            audience: jwtAudience,
        }
    );
}

function verifyAuthToken(token, config = getConfig()) {
    return jwt.verify(token, config.jwtSecret, {
        issuer: config.jwtIssuer,
        audience: config.jwtAudience,
    });
}

module.exports = { signAuthToken, verifyAuthToken };
