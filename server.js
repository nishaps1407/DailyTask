
const express = require("express");
const db = require("./database");
require("dotenv").config();

const webpush = require("web-push");

const app = express();
const PORT = process.env.PORT || 3000;

// ==========================================
// 1. CONFIGURE WEB PUSH
// ==========================================

webpush.setVapidDetails(
    process.env.VAPID_SUBJECT,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
);

// ==========================================
// 2. MIDDLEWARE
// ==========================================

app.use(express.json());
app.use(express.static(__dirname));

// ==========================================
// 3. HOME PAGE
// ==========================================

app.get("/", function(req, res) {
    res.sendFile(__dirname + "/index.html");
});

// ==========================================
// 4. BACKEND HEALTH CHECK
// ==========================================

app.get("/api/health", function(req, res) {
    res.json({
        message: "DailyTask Backend is Working!",
        status: "Success"
    });
});

// ==========================================
// 5. GET ALL TASKS
// ==========================================

app.get("/api/tasks", function(req, res) {
    const tasks = db.prepare(
        "SELECT * FROM tasks"
    ).all();

    res.json(tasks);
});

// ==========================================
// 6. ADD A TASK
// ==========================================

app.post("/api/tasks", function(req, res) {

    const { name, date, time, priority, category, notes } = req.body;
    if (!name || !name.trim()) {
        return res.status(400).json({
            message: "Task name is required"
        });
    }

    const result = db.prepare(`
    INSERT INTO tasks
    (name, done, date, time, priority, category, notes)
    VALUES (?, 0, ?, ?, ?, ?, ?)
`).run(
    name.trim(),
    date || null,
    time || null,
    priority || "Medium",
    category || "Other",
    notes || ""
);
    res.status(201).json({
        message: "Task added successfully!",
        id: result.lastInsertRowid
    });
});

// ==========================================
// 7. UPDATE A TASK
// ==========================================

app.put("/api/tasks/:id", function(req, res) {

    const id = req.params.id;

    const {
    name,
    done,
    date,
    time,
    priority,
    category,
    notes
} = req.body;

    if (!name || !name.trim()) {
        return res.status(400).json({
            message: "Task name is required"
        });
    }

    const result = db.prepare(`
        UPDATE tasks
        SET
            name = ?,
            done = ?,
            date = ?,
            time = ?,
            priority = ?,
            category = ?,
            reminded = 0
        WHERE id = ?
    `).run(
        name.trim(),
        done ? 1 : 0,
        date || null,
        time || null,
        priority || "Medium",
        category || "Other",
        id
    );

    if (result.changes === 0) {
        return res.status(404).json({
            message: "Task not found"
        });
    }

    res.json({
        message: "Task updated successfully!"
    });
});

// ==========================================
// 8. DELETE A TASK
// ==========================================

app.delete("/api/tasks/:id", function(req, res) {

    const id = req.params.id;

    const result = db.prepare(
        "DELETE FROM tasks WHERE id = ?"
    ).run(id);

    if (result.changes === 0) {
        return res.status(404).json({
            message: "Task not found"
        });
    }

    res.json({
        message: "Task deleted successfully!"
    });
});

// ==========================================
// 9. SAVE PUSH SUBSCRIPTION
// ==========================================

app.post("/api/subscribe", function(req, res) {

    const subscription = req.body;

    if (!subscription || !subscription.endpoint) {
        return res.status(400).json({
            message: "Invalid subscription"
        });
    }

    const existing = db.prepare(
        "SELECT id, subscription FROM subscriptions"
    ).all();

    let found = false;

    for (const item of existing) {

        const saved = JSON.parse(item.subscription);

        if (saved.endpoint === subscription.endpoint) {

            db.prepare(`
                UPDATE subscriptions
                SET subscription = ?
                WHERE id = ?
            `).run(
                JSON.stringify(subscription),
                item.id
            );

            found = true;
            break;
        }
    }

    if (!found) {
        db.prepare(`
            INSERT INTO subscriptions (subscription)
            VALUES (?)
        `).run(JSON.stringify(subscription));
    }

    res.json({
        message: "Subscription saved successfully!"
    });
});

// ==========================================
// 10. GET VAPID PUBLIC KEY
// ==========================================

app.get("/api/vapid-public-key", function(req, res) {

    res.send(process.env.VAPID_PUBLIC_KEY);

});

// ==========================================
// 11. SEND TEST NOTIFICATION
// ==========================================

app.post("/api/send-test-notification", async function(req, res) {

    const subscriptions = db.prepare(
        "SELECT * FROM subscriptions"
    ).all();

    console.log("Active subscriptions:", subscriptions.length);

    if (subscriptions.length === 0) {
        return res.status(404).json({
            message: "No subscriptions found!"
        });
    }

    let sent = 0;

    for (const item of subscriptions) {

        try {

            const subscription = JSON.parse(item.subscription);

            await webpush.sendNotification(
                subscription,
                JSON.stringify({
                    title: "DailyTask Reminder 🎯",
                    body: "Your push notification is working successfully!"
                })
            );

            sent++;

        } catch (error) {

            console.log("Notification error:", error.message);

            if (
                error.statusCode === 404 ||
                error.statusCode === 410
            ) {
                db.prepare(
                    "DELETE FROM subscriptions WHERE id = ?"
                ).run(item.id);
            }
        }
    }

    res.json({
        message: "Test notification sent!",
        successful: sent
    });

});

// ==========================================
// 12. AUTOMATIC TASK REMINDER SCHEDULER
// ==========================================

let checkingReminders = false;

async function checkTaskReminders() {

    if (checkingReminders) return;

    checkingReminders = true;

    try {

        const now = new Date();

        // Get current local date and time
        const date = [
            now.getFullYear(),
            String(now.getMonth() + 1).padStart(2, "0"),
            String(now.getDate()).padStart(2, "0")
        ].join("-");

        const time =
            String(now.getHours()).padStart(2, "0") + ":" +
            String(now.getMinutes()).padStart(2, "0");

        const currentDateTime = date + " " + time;

        // Get pending tasks
        const tasks = db.prepare(`
            SELECT * FROM tasks
            WHERE done = 0
            AND reminded = 0
            AND date IS NOT NULL
            AND time IS NOT NULL
        `).all();

        const subscriptions = db.prepare(
            "SELECT * FROM subscriptions"
        ).all();

        console.log("Active subscriptions:", subscriptions.length);

        for (const task of tasks) {

            const taskDateTime = task.date + " " + task.time;

            if (taskDateTime > currentDateTime) {
                continue;
            }

            let sent = false;

            for (const item of subscriptions) {

                try {

                    const subscription = JSON.parse(item.subscription);

                    await webpush.sendNotification(
                        subscription,
                        JSON.stringify({
                            title: "DailyTask Reminder 🎯",
                            body: "Time to complete: " + task.name
                        })
                    );

                    sent = true;

                } catch (error) {

                    console.log("Reminder error:", error.message);

                    if (
                        error.statusCode === 404 ||
                        error.statusCode === 410
                    ) {
                        db.prepare(
                            "DELETE FROM subscriptions WHERE id = ?"
                        ).run(item.id);
                    }
                }
            }

            if (sent) {

                db.prepare(`
                    UPDATE tasks
                    SET reminded = 1
                    WHERE id = ?
                `).run(task.id);

                console.log("Reminder sent for:", task.name);
            }
        }

    } catch (error) {

        console.error("Reminder scheduler error:", error);

    } finally {

        checkingReminders = false;

    }
}

// ==========================================
// 13. CHECK REMINDERS EVERY 15 SECONDS
// ==========================================

setInterval(checkTaskReminders, 15000);

// Check once when server starts
checkTaskReminders();

// ==========================================
// 14. START SERVER
// ==========================================

app.listen(PORT, function() {

    console.log("DailyTask server is running!");
    console.log("Open http://localhost:3000");

});
