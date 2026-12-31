
const Database = require("better-sqlite3");

// Create or open database
const db = new Database("dailytask.db");

// Create tasks table
db.prepare(`
    CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        done INTEGER DEFAULT 0,
        date TEXT,
        time TEXT
    )
`).run();

// Create subscriptions table
db.prepare(`
    CREATE TABLE IF NOT EXISTS subscriptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subscription TEXT NOT NULL
    )
`).run();

// Add reminder tracking column if it doesn't exist
const columns = db.prepare("PRAGMA table_info(tasks)").all();

if (!columns.some(column => column.name === "reminded")) {
    db.prepare(`
        ALTER TABLE tasks
        ADD COLUMN reminded INTEGER DEFAULT 0
    `).run();
}

// Export database

console.log("DailyTask Database Created Successfully!");
module.exports = db;

// Add priority column if it does not exist
const taskColumns = db.prepare(
    "PRAGMA table_info(tasks)"
).all();

if (!taskColumns.some(column => column.name === "priority")) {
    db.prepare(`
        ALTER TABLE tasks
        ADD COLUMN priority TEXT DEFAULT 'Medium'
    `).run();

    console.log("Task Priority Column Added Successfully!");
}


// Add category column if it does not exist
const categoryColumn = db.prepare(
    "PRAGMA table_info(tasks)"
).all();

if (!categoryColumn.some(column => column.name === "category")) {

    db.prepare(`
        ALTER TABLE tasks
        ADD COLUMN category TEXT DEFAULT 'Other'
    `).run();

    console.log("Task Category Column Added Successfully!");

}

// Add Notes Column
const notesColumn = db.prepare(
    "PRAGMA table_info(tasks)"
).all();

if (!notesColumn.some(column => column.name === "notes")) {

    db.prepare(`
        ALTER TABLE tasks
        ADD COLUMN notes TEXT DEFAULT ''
    `).run();

    console.log("Task Notes Column Added Successfully!");
}