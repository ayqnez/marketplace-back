require("dotenv").config();
const http = require("http");
const { handleRequest } = require("./router");

const PORT = process.env.PORT || 5000;

const server = http.createServer(handleRequest);

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});