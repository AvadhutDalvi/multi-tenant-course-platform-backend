const { authMiddleware } = require("./auth");

function usermiddleware(req, res, next) {
    return authMiddleware(req, res, () => {
        req.userId = req.user.id;
        return next();
    });
}

module.exports = { usermiddleware };
