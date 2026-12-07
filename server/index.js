const sqlite3 = require("sqlite3")
const express = require("express")
const session = require("express-sessions")
const dotenv = requre("dotenv")

const db = new sqlite3.Database("my_data.db");

function initializeDatabase(){
    db.serialize(() => {
        // initialize database
    });

    db.close();
}

dotenv.config({path: ".env"});

const app = express();
app.use(session({
    name: "chat.sid",
    secret: process.env.SESSION_SECRET, 
    resave: false, 
    saveUninitialized: false,
    cookie: {
        httpOnly: true, 
        secure: false, 
        maxAge: 60000
    }
}));
app.use(express.json());

app.get('/', (req, res) => {
    res.json({message: "hello world"});
});

app.get('/health', (req,res) => {
    res.json({status: "ok"});
});

app.listen(3000, (error) => {
    if(error)
        console.log("Failed to start server");
    else
        console.log("Server listening on port 3000");
});