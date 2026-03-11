require("dotenv").config();
const jwt = require("jsonwebtoken");
const { sendJSON } = require("./auth");

const JWT_SECRET = process.env.JWT_SECRET;

function authenticate(req, res) {
    const authHeader = req.headers["authorization"];

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        sendJSON(res, 401, { error: "Access denied. No token provided." });
        return null;
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        return decoded;
    } catch (error) {
        sendJSON(res, 401, { error: "Invalid or expired token." });
        return null;
    }
}

module.exports = { authenticate };