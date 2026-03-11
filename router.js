const { register, login, sendJSON } = require("./auth");
const { authenticate } = require("./middleware");
const { getUsers, findUserById } = require("./db");
const {
    getAllProducts,
    getProductById,
    createNewProduct,
    updateProduct,
    deleteProduct,
    addCommentToProduct,
    buyProduct,
    getMyPurchases,
} = require("./products");

function parseBody(req) {
    return new Promise((resolve, reject) => {
        let body = "";

        req.on("data", (chunk) => {
            body += chunk.toString();
        });

        req.on("end", () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch (error) {
                reject(new Error("Invalid JSON"));
            }
        });

        req.on("error", reject);
    });
}

async function handleRequest(req, res) {
    const { method, url } = req;

    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

    if (method === "OPTIONS") {
        res.writeHead(204);
        return res.end();
    }

    const urlObj = new URL(url, "http://localhost:5000");
    const pathname = urlObj.pathname;
    const parts = pathname.split("/").filter(Boolean);

    try {
        if (method === "POST" && pathname === "/register") {
            const body = await parseBody(req);
            return await register(req, res, body);
        }

        if (method === "POST" && pathname === "/login") {
            const body = await parseBody(req);
            return await login(req, res, body);
        }

        if (method === "GET" && pathname === "/me") {
            const currentUser = authenticate(req, res);
            if (!currentUser) return;

            const fullUser = findUserById(currentUser.userId);

            if (!fullUser) {
                return sendJSON(res, 404, { error: "User not found" });
            }

            return sendJSON(res, 200, {
                message: "Authorized user",
                user: {
                    id: fullUser.id,
                    username: fullUser.username,
                    email: fullUser.email,
                    balance: fullUser.balance ?? 0,
                    createdAt: fullUser.createdAt,
                },
            });
        }

        if (method === "GET" && pathname === "/users") {
            const currentUser = authenticate(req, res);
            if (!currentUser) return;

            const users = getUsers();

            const safeUsers = users.map((user) => ({
                id: user.id,
                username: user.username,
                email: user.email,
                balance: user.balance ?? 0,
                createdAt: user.createdAt,
            }));

            return sendJSON(res, 200, { users: safeUsers });
        }

        if (method === "GET" && parts[0] === "users" && parts[1] && parts.length === 2) {
            const user = findUserById(parts[1]);

            if (!user) {
                return sendJSON(res, 404, { error: "User not found" });
            }

            return sendJSON(res, 200, {
                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    balance: user.balance ?? 0,
                    createdAt: user.createdAt,
                },
            });
        }

        if (method === "GET" && pathname === "/products") {
            return getAllProducts(req, res);
        }

        if (method === "GET" && parts[0] === "products" && parts[1] && parts.length === 2) {
            return getProductById(req, res, parts[1]);
        }

        if (method === "POST" && pathname === "/products") {
            const currentUser = authenticate(req, res);
            if (!currentUser) return;

            const body = await parseBody(req);
            return createNewProduct(req, res, body, currentUser);
        }

        if (method === "PUT" && parts[0] === "products" && parts[1] && parts.length === 2) {
            const currentUser = authenticate(req, res);
            if (!currentUser) return;

            const body = await parseBody(req);
            return updateProduct(req, res, parts[1], body, currentUser);
        }

        if (method === "DELETE" && parts[0] === "products" && parts[1] && parts.length === 2) {
            const currentUser = authenticate(req, res);
            if (!currentUser) return;

            return deleteProduct(req, res, parts[1], currentUser);
        }

        if (
            method === "POST" &&
            parts[0] === "products" &&
            parts[1] &&
            parts[2] === "comments"
        ) {
            const currentUser = authenticate(req, res);
            if (!currentUser) return;

            const body = await parseBody(req);
            return addCommentToProduct(req, res, parts[1], body, currentUser);
        }

        if (
            method === "POST" &&
            parts[0] === "products" &&
            parts[1] &&
            parts[2] === "buy"
        ) {
            const currentUser = authenticate(req, res);
            if (!currentUser) return;

            return buyProduct(req, res, parts[1], currentUser);
        }

        if (method === "GET" && pathname === "/purchases/me") {
            const currentUser = authenticate(req, res);
            if (!currentUser) return;

            return getMyPurchases(req, res, currentUser);
        }

        return sendJSON(res, 404, {
            error: `Route ${method} ${pathname} not found`,
        });
    } catch (error) {
        console.error("Server error:", error.message);
        return sendJSON(res, 500, { error: "Internal server error" });
    }
}

module.exports = { handleRequest };