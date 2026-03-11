const {
    getProducts,
    saveProducts,
    findProductById,
    createProduct,
    getUsers,
    saveUsers,
    createPurchase,
    getPurchases,
} = require("./db");
const { sendJSON } = require("./auth");

function generateId() {
    return Date.now().toString() + Math.floor(Math.random() * 10000).toString();
}

function calculateAverageRating(comments) {
    if (!comments || comments.length === 0) return 0;

    const sum = comments.reduce((acc, comment) => acc + Number(comment.rating), 0);
    return Number((sum / comments.length).toFixed(1));
}

function formatProduct(product) {
    return {
        ...product,
        averageRating: calculateAverageRating(product.comments || []),
    };
}

function validateProductInput(body) {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const descr = typeof body.descr === "string" ? body.descr.trim() : "";
    const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
    const price = Number(body.price);
    const quantity = Number(body.quantity);

    if (!title) return "Title is required";
    if (!descr) return "Description is required";
    if (!imageUrl) return "Image URL is required";
    if (Number.isNaN(price) || price <= 0) return "Price must be greater than 0";
    if (Number.isNaN(quantity) || quantity < 1) return "Quantity must be at least 1";

    return null;
}

function getAllProducts(req, res) {
    const products = getProducts();
    const result = products.map(formatProduct);
    return sendJSON(res, 200, { products: result });
}

function getProductById(req, res, productId) {
    const product = findProductById(productId);

    if (!product) {
        return sendJSON(res, 404, { error: "Product not found" });
    }

    return sendJSON(res, 200, { product: formatProduct(product) });
}

function createNewProduct(req, res, body, currentUser) {
    const error = validateProductInput(body);
    if (error) {
        return sendJSON(res, 400, { error });
    }

    const newProduct = {
        id: generateId(),
        title: body.title.trim(),
        descr: body.descr.trim(),
        imageUrl: body.imageUrl.trim(),
        author: currentUser.username,
        authorId: currentUser.userId,
        price: Number(body.price),
        quantity: Number(body.quantity),
        comments: [],
        createdAt: new Date().toISOString(),
    };

    createProduct(newProduct);

    return sendJSON(res, 201, {
        message: "Product created successfully",
        product: formatProduct(newProduct),
    });
}

function updateProduct(req, res, productId, body, currentUser) {
    const products = getProducts();
    const index = products.findIndex((product) => product.id === productId);

    if (index === -1) {
        return sendJSON(res, 404, { error: "Product not found" });
    }

    const product = products[index];

    if (product.authorId !== currentUser.userId) {
        return sendJSON(res, 403, { error: "You can update only your own product" });
    }

    const error = validateProductInput(body);
    if (error) {
        return sendJSON(res, 400, { error });
    }

    products[index] = {
        ...product,
        title: body.title.trim(),
        descr: body.descr.trim(),
        imageUrl: body.imageUrl.trim(),
        price: Number(body.price),
        quantity: Number(body.quantity),
    };

    saveProducts(products);

    return sendJSON(res, 200, {
        message: "Product updated successfully",
        product: formatProduct(products[index]),
    });
}

function deleteProduct(req, res, productId, currentUser) {
    const products = getProducts();
    const product = products.find((item) => item.id === productId);

    if (!product) {
        return sendJSON(res, 404, { error: "Product not found" });
    }

    if (product.authorId !== currentUser.userId) {
        return sendJSON(res, 403, { error: "You can delete only your own product" });
    }

    const filteredProducts = products.filter((item) => item.id !== productId);
    saveProducts(filteredProducts);

    return sendJSON(res, 200, { message: "Product deleted successfully" });
}

function addCommentToProduct(req, res, productId, body, currentUser) {
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const rating = Number(body.rating);

    if (!text) {
        return sendJSON(res, 400, { error: "Comment text is required" });
    }

    if (Number.isNaN(rating) || rating < 1 || rating > 5) {
        return sendJSON(res, 400, { error: "Rating must be from 1 to 5" });
    }

    const products = getProducts();
    const index = products.findIndex((product) => product.id === productId);

    if (index === -1) {
        return sendJSON(res, 404, { error: "Product not found" });
    }

    const newComment = {
        id: generateId(),
        userId: currentUser.userId,
        username: currentUser.username,
        rating,
        text,
        createdAt: new Date().toISOString(),
    };

    if (!Array.isArray(products[index].comments)) {
        products[index].comments = [];
    }

    products[index].comments.push(newComment);
    saveProducts(products);

    return sendJSON(res, 201, {
        message: "Comment added successfully",
        product: formatProduct(products[index]),
    });
}

function buyProduct(req, res, productId, currentUser) {
    const users = getUsers();
    const products = getProducts();

    const userIndex = users.findIndex((user) => user.id === currentUser.userId);
    if (userIndex === -1) {
        return sendJSON(res, 404, { error: "User not found" });
    }

    const productIndex = products.findIndex((product) => product.id === productId);
    if (productIndex === -1) {
        return sendJSON(res, 404, { error: "Product not found" });
    }

    const user = users[userIndex];
    const product = products[productIndex];

    if (product.authorId === user.id) {
        return sendJSON(res, 400, { error: "You cannot buy your own product" });
    }

    if (product.quantity <= 0) {
        return sendJSON(res, 400, { error: "Product is out of stock" });
    }

    if ((user.balance ?? 0) < product.price) {
        return sendJSON(res, 400, { error: "Insufficient balance" });
    }

    users[userIndex] = {
        ...user,
        balance: Number((user.balance - product.price).toFixed(2)),
    };

    products[productIndex] = {
        ...product,
        quantity: product.quantity - 1,
    };

    const purchase = {
        id: generateId(),
        userId: user.id,
        username: user.username,
        productId: product.id,
        productTitle: product.title,
        productImageUrl: product.imageUrl,
        price: product.price,
        sellerId: product.authorId,
        sellerUsername: product.author,
        purchasedAt: new Date().toISOString(),
    };

    saveUsers(users);
    saveProducts(products);
    createPurchase(purchase);

    return sendJSON(res, 200, {
        message: "Product purchased successfully",
        purchase,
        user: {
            id: users[userIndex].id,
            username: users[userIndex].username,
            email: users[userIndex].email,
            balance: users[userIndex].balance,
        },
        product: formatProduct(products[productIndex]),
    });
}

function getMyPurchases(req, res, currentUser) {
    const purchases = getPurchases();
    const userPurchases = purchases.filter(
        (purchase) => purchase.userId === currentUser.userId
    );

    return sendJSON(res, 200, { purchases: userPurchases });
}

module.exports = {
    getAllProducts,
    getProductById,
    createNewProduct,
    updateProduct,
    deleteProduct,
    addCommentToProduct,
    buyProduct,
    getMyPurchases,
};