
self.addEventListener("install", function(event) {
    console.log("DailyTask Service Worker installed!");
    self.skipWaiting();
});

self.addEventListener("activate", function(event) {
    console.log("DailyTask Service Worker activated!");
    event.waitUntil(self.clients.claim());
});

// Listen for push notifications
self.addEventListener("push", function(event) {
    let data = {};

    if (event.data) {
        data = event.data.json();
    }

    const title = data.title || "DailyTask Reminder";

    const options = {
    body: data.body || "You have a task to complete!",
    icon: "/favicon.ico",
    tag: "dailytask-" + (data.body || "reminder"),
    renotify: false
};

    event.waitUntil(
        self.registration.showNotification(title, options)
    );
});
