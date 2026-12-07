const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database("my_data.db");

function initializeDatabase(){
    db.serialize(() => {
        // initialize database
    });

    db.close();
}