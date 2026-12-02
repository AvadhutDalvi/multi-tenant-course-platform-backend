const { authMiddleware } = require("./auth");

function adminmiddleware(req, res, next) {
    return authMiddleware(req, res, () => {
        if (req.user.role !== "admin") {
            return res.status(403).json({ message: "Access denied" });
        }
        req.userId = req.user.id;
        return next();
    });
}

module.exports = { adminmiddleware };
