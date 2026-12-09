

// Import the Express library to create our HTTP application.
const express = require("express");

// Import express-session to manage user login sessions.
const session = require("express-session");

// Import dotenv to load environment variables from the .env file.
const dotenv = require("dotenv");

// Import Node.js HTTP to create a server that supports HTTP and WebSockets.
const http = require("http");

// Import our WebSocket server creation function.
const createWebSocketServer = require("./websocket/server.js");

// Import the existing HTTP routes.
const authRouter = require("./HTTP/routes/auth.js");
const chatsRouter = require("./HTTP/routes/chats.js");

// Real-time metrics (active connections, message rates, etc.)
const { metricsHandler } = require("./metrics.js");

// Load environment variables from the .env file.
dotenv.config({ path: ".env" });

// Create the Express application.
const app = express();

// Create one shared session middleware.
// Both HTTP requests and WebSocket connections will use this.
const sessionMiddleware = session({
    name: "chat.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        maxAge: 24 * 60 * 60 * 1000
    }
});

// Apply session middleware to HTTP requests.
app.use(sessionMiddleware);

// Parse incoming JSON request bodies.
app.use(express.json());

// Keep the existing HTTP route mounts unchanged.
app.use("/auth", authRouter);
app.use("/chats", chatsRouter);

// Existing home route.
app.get("/", (req, res) => {
    res.json({ message: "hello world" });
});

// Existing health-check route.
app.get("/health", (req, res) => {
    res.json({ status: "ok" });
});

// Create the shared HTTP server using our Express application.
const server = http.createServer(app);

// Attach the WebSocket server to the same HTTP server.
const wss = createWebSocketServer(server,sessionMiddleware);

// Real-time metrics endpoint
// Phones reach it via the Vite proxy: http://<laptop-ip>:5173/api/metrics
app.get("/metrics", (req, res) => {
    metricsHandler(req, res, wss, null);
});

// Apply the same login session middleware to incoming WebSocket connections.
wss.on("headers", (headers, request) => {
    // WebSocket handshake headers are handled by the shared HTTP server.
});

// Start the HTTP and WebSocket server on port 3000.
server.listen(3000, (error) => {
    if (error) {
        console.log("Failed to start server");
    } else {
        console.log("Server listening on port 3000");
    }
});
