require("dotenv").config();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const {
    findUserByUsername,
    findUserByEmail,
    findUserByUsernameOrEmail,
    createUser,
} = require("./db");

const JWT_SECRET = process.env.JWT_SECRET;
const SALT_ROUNDS = 10;

function sendJSON(res, statusCode, data) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json",
    });
    res.end(JSON.stringify(data));
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function register(req, res, body) {
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!username) {
        return sendJSON(res, 400, { error: "Username is required" });
    }

    if (!email) {
        return sendJSON(res, 400, { error: "Email is required" });
    }

    if (!isValidEmail(email)) {
        return sendJSON(res, 400, { error: "Email is invalid" });
    }

    if (!password) {
        return sendJSON(res, 400, { error: "Password is required" });
    }

    if (password.length < 6) {
        return sendJSON(res, 400, {
            error: "Password must be at least 6 characters long",
        });
    }

    const existingUsername = findUserByUsername(username);
    if (existingUsername) {
        return sendJSON(res, 409, { error: "Username already exists" });
    }

    const existingEmail = findUserByEmail(email);
    if (existingEmail) {
        return sendJSON(res, 409, { error: "Email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const newUser = {
        id: Date.now().toString(),
        username,
        email,
        password: hashedPassword,
        balance: 1000,
        createdAt: new Date().toISOString(),
    };

    createUser(newUser);

    return sendJSON(res, 201, {
        message: "User registered successfully",
        user: {
            id: newUser.id,
            username: newUser.username,
            email: newUser.email,
            balance: newUser.balance,
            createdAt: newUser.createdAt,
        },
    });
}

async function login(req, res, body) {
    const loginValue =
        typeof body.login === "string"
            ? body.login.trim()
            : typeof body.username === "string"
                ? body.username.trim()
                : typeof body.email === "string"
                    ? body.email.trim()
                    : "";

    const password = typeof body.password === "string" ? body.password : "";

    if (!loginValue || !password) {
        return sendJSON(res, 400, {
            error: "Login and password are required",
        });
    }

    const user = findUserByUsernameOrEmail(loginValue);

    if (!user) {
        return sendJSON(res, 401, {
            error: "Invalid login or password",
        });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
        return sendJSON(res, 401, {
            error: "Invalid login or password",
        });
    }

    const token = jwt.sign(
        {
            userId: user.id,
            username: user.username,
            email: user.email,
            balance: user.balance,
        },
        JWT_SECRET,
        { expiresIn: "1h" }
    );

    return sendJSON(res, 200, {
        message: "Login successful",
        token,
        user: {
            id: user.id,
            username: user.username,
            email: user.email,
            balance: user.balance,
        },
    });
}

module.exports = {
    register,
    login,
    sendJSON,
};