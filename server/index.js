const express = require("express")
const session = require("express-session")
const dotenv = require("dotenv")
const http = require("http")
const createWebSocketServer = require("./websocket/server.js")
const getWebSocketMetrics = require("./websocket/metrics.js")
const monitorWebSocketConnections = require("./websocket/heartbeat.js")
const { metricsHandler } = require("./metrics.js")
const authRouter = require('./HTTP/routes/auth.js')
const chatsRouter = require('./HTTP/routes/chats.js')

dotenv.config({path: ".env"});

const app = express();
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
app.use(sessionMiddleware);
app.use(express.json());
app.use('/auth', authRouter);
app.use('/chats', chatsRouter);

app.get('/', (req, res) => {
    res.json({message: "hello world"});
});

app.get('/health', (req,res) => {
    res.json({status: "ok"});
});

const server = http.createServer(app);
const wss = createWebSocketServer(server, sessionMiddleware);
monitorWebSocketConnections(wss);

app.get("/metrics", (req, res) => {
    const { connections, rooms } = getWebSocketMetrics(wss);
    metricsHandler(req, res, { clients: { size: connections } }, { size: rooms });
});

server.listen(3000, (error) => {
    if(error)
        console.log("Failed to start server");
    else
        console.log("Server listening on port 3000");
});
