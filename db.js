const fs = require("fs");
const path = require("path");

const USERS_DB_PATH = path.join(__dirname, "users.json");
const PRODUCTS_DB_PATH = path.join(__dirname, "products.json");
const PURCHASES_DB_PATH = path.join(__dirname, "purchases.json");

function ensureFile(filePath) {
    if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, "[]", "utf-8");
    }
}

function readJSON(filePath) {
    ensureFile(filePath);
    const data = fs.readFileSync(filePath, "utf-8");
    return data.trim() ? JSON.parse(data) : [];
}

function writeJSON(filePath, data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

// USERS
function getUsers() {
    return readJSON(USERS_DB_PATH);
}

function saveUsers(users) {
    writeJSON(USERS_DB_PATH, users);
}

function findUserByUsername(username) {
    const users = getUsers();
    return users.find(
        (user) => user.username.toLowerCase() === username.toLowerCase()
    );
}

function findUserByEmail(email) {
    const users = getUsers();
    return users.find(
        (user) => user.email && user.email.toLowerCase() === email.toLowerCase()
    );
}

function findUserByUsernameOrEmail(login) {
    const users = getUsers();
    const value = login.toLowerCase();

    return users.find(
        (user) =>
            user.username.toLowerCase() === value ||
            (user.email && user.email.toLowerCase() === value)
    );
}

function findUserById(id) {
    const users = getUsers();
    return users.find((user) => user.id === id);
}

function createUser(user) {
    const users = getUsers();
    users.push(user);
    saveUsers(users);
}

// PRODUCTS
function getProducts() {
    return readJSON(PRODUCTS_DB_PATH);
}

function saveProducts(products) {
    writeJSON(PRODUCTS_DB_PATH, products);
}

function findProductById(id) {
    const products = getProducts();
    return products.find((product) => product.id === id);
}

function createProduct(product) {
    const products = getProducts();
    products.push(product);
    saveProducts(products);
}

// PURCHASES
function getPurchases() {
    return readJSON(PURCHASES_DB_PATH);
}

function savePurchases(purchases) {
    writeJSON(PURCHASES_DB_PATH, purchases);
}

function createPurchase(purchase) {
    const purchases = getPurchases();
    purchases.push(purchase);
    savePurchases(purchases);
}

module.exports = {
    getUsers,
    saveUsers,
    findUserByUsername,
    findUserByEmail,
    findUserByUsernameOrEmail,
    findUserById,
    createUser,

    getProducts,
    saveProducts,
    findProductById,
    createProduct,

    getPurchases,
    savePurchases,
    createPurchase,
};