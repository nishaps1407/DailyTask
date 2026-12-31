
// ==========================================
// 1. GET HTML ELEMENTS
// ==========================================

const taskInput = document.getElementById("taskInput");
const taskDate = document.getElementById("taskDate");
const taskTime = document.getElementById("taskTime");
const taskPriority = document.getElementById("taskPriority");
const taskCategory = document.getElementById("taskCategory");
const taskNotes = document.getElementById("taskNotes");

const addTaskBtn = document.getElementById("addTaskBtn");
const taskList = document.getElementById("taskList");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const sortTasks = document.getElementById("sortTasks");

const allBtn = document.getElementById("allBtn");
const pendingBtn = document.getElementById("pendingBtn");
const completedBtn = document.getElementById("completedBtn");

const allCount = document.getElementById("allCount");
const pendingCount = document.getElementById("pendingCount");
const completedCount = document.getElementById("completedCount");

const enableNotificationsBtn =
    document.getElementById("enableNotificationsBtn");

let currentFilter = "all";
let tasks = [];


// ==========================================
// 2. LOAD TASKS FROM DATABASE
// ==========================================

async function loadTasks() {
    try {
        const response = await fetch("/api/tasks");

        if (!response.ok) {
            throw new Error("Could not load tasks");
        }

        tasks = await response.json();
displayCalendar();
displayTasks();
checkWebsiteReminders();

    } catch (error) {
        console.error("Error loading tasks:", error);
    }
}


// ==========================================
// 3. DISPLAY TASKS
// ==========================================

function displayTasks() {

    taskList.innerHTML = "";

    const searchText = searchInput.value.toLowerCase();
    
// Sort tasks
let sortedTasks = [...tasks];

if (sortTasks.value === "high-low") {

    const order = { High: 3, Medium: 2, Low: 1 };

    sortedTasks.sort((a, b) =>
        (order[b.priority || "Medium"] || 2) -
        (order[a.priority || "Medium"] || 2)
    );

} else if (sortTasks.value === "low-high") {

    const order = { High: 3, Medium: 2, Low: 1 };

    sortedTasks.sort((a, b) =>
        (order[a.priority || "Medium"] || 2) -
        (order[b.priority || "Medium"] || 2)
    );

} else if (sortTasks.value === "name-asc") {

    sortedTasks.sort((a, b) =>
        a.name.localeCompare(b.name)
    );

} else if (sortTasks.value === "name-desc") {

    sortedTasks.sort((a, b) =>
        b.name.localeCompare(a.name)
    );

}
    sortedTasks.forEach(function(task) {

        // Search filter
        if (!task.name.toLowerCase().includes(searchText)) {
            return;
        }

        // Category filter
const selectedCategory = categoryFilter.value;

if (
    selectedCategory !== "all" &&
    (task.category || "Other") !== selectedCategory
) {
    return;
}
        // Deadline Status Filter
const deadlineFilter = document.getElementById("deadlineFilter");

if (deadlineFilter) {

    const selectedDeadline = deadlineFilter.value;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const taskDate = task.date
        ? new Date(task.date + "T00:00:00")
        : null;

    if (selectedDeadline === "completed" && !task.done) {
        return;
    }

    if (selectedDeadline === "overdue") {
        if (task.done || !taskDate || taskDate >= today) {
            return;
        }
    }

    if (selectedDeadline === "today") {
        if (task.done || !taskDate || taskDate.getTime() !== today.getTime()) {
            return;
        }
    }

    if (selectedDeadline === "upcoming") {
        if (task.done || !taskDate || taskDate <= today) {
            return;
        }
    }
}

        // Status filters
        if (currentFilter === "pending" && task.done) {
            return;
        }

        if (currentFilter === "completed" && !task.done) {
            return;
        }

        const newTask = document.createElement("li");

        // Checkbox
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = Boolean(task.done);

      checkbox.addEventListener("change", async function() {

    await updateTask(task, {
        name: task.name,
        done: checkbox.checked,
        date: task.date,
        time: task.time,
        priority: task.priority || "Medium",
        category: task.category || "Other",
        notes: task.notes || ""
    });

    if (checkbox.checked && typeof confetti === "function") {
    confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
    });
}
const completionSound = new Audio(
    "https://cdn.pixabay.com/audio/2022/03/15/audio_783b8f3f6f.mp3"
);

completionSound.play();

if (checkbox.checked) {
    alert("🎉 Great job! Task completed successfully!");
}

});

        newTask.appendChild(checkbox);

// Task Category
const categoryLabel = document.createElement("span");

categoryLabel.textContent =
    "Category: " + (task.category || "Other");

categoryLabel.classList.add("category-label");

newTask.appendChild(categoryLabel);



        // Task name
        const taskText = document.createElement("span");
        taskText.textContent = task.name;

        if (task.done) {
            taskText.classList.add("completed");
        }

        newTask.appendChild(taskText);

        // Task Notes
if (task.notes && task.notes.trim() !== "") {

    const notesLabel = document.createElement("p");

    notesLabel.textContent = "Notes: " + task.notes;

    notesLabel.classList.add("task-notes");

    newTask.appendChild(notesLabel);

}


        // Date and time
        if (task.date || task.time) {

            const dateTimeLabel = document.createElement("small");

            dateTimeLabel.textContent =
                (task.date || "") + " " + (task.time || "");

            newTask.appendChild(dateTimeLabel);
        }

        // Task Deadline Status
const deadlineLabel = document.createElement("span");

if (task.done) {

    deadlineLabel.textContent = "Completed";
    deadlineLabel.classList.add("deadline-completed");

} else if (task.date) {

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const deadline = new Date(task.date + "T00:00:00");

    if (deadline.getTime() < today.getTime()) {

        deadlineLabel.textContent = "Overdue";
        deadlineLabel.classList.add("deadline-overdue");

    } else if (deadline.getTime() === today.getTime()) {

        deadlineLabel.textContent = "Due Today";
        deadlineLabel.classList.add("deadline-today");

    } else {

        deadlineLabel.textContent = "Upcoming";
        deadlineLabel.classList.add("deadline-upcoming");

    }

} else {

    deadlineLabel.textContent = "No Deadline";
    deadlineLabel.classList.add("deadline-upcoming");

}

newTask.appendChild(deadlineLabel);

        // Reminder Indicator
const reminderLabel = document.createElement("span");

if (task.date && task.time && !task.done) {

    reminderLabel.textContent = "🔔 Reminder Set";
    reminderLabel.classList.add("reminder-label");

} else if (task.done) {

    reminderLabel.textContent = "✓ Finished";
    reminderLabel.classList.add("reminder-label");

} else {

    reminderLabel.textContent = "No Reminder";
    reminderLabel.classList.add("reminder-label");

}

newTask.appendChild(reminderLabel);


        // Priority
        const priorityLabel = document.createElement("span");

        const priority = task.priority || "Medium";

        priorityLabel.textContent = "Priority: " + priority;

        priorityLabel.classList.add("priority");

        if (priority === "High") {
            priorityLabel.classList.add("high-priority");
        } else if (priority === "Low") {
            priorityLabel.classList.add("low-priority");
        } else {
            priorityLabel.classList.add("medium-priority");
        }

        newTask.appendChild(priorityLabel);


        // ==================================
        // EDIT BUTTON
        // ==================================

        const editBtn = document.createElement("button");

        editBtn.textContent = "Edit";

        
editBtn.addEventListener("click", async function() {

    const newName = prompt(
        "Enter new task name:",
        task.name
    );
    const newNotes = prompt(
    "Edit task notes:",
    task.notes || ""
);

    if (newName === null || !newName.trim()) {
        return;
    }

    const newDate = prompt(
        "Enter new date (YYYY-MM-DD):",
        task.date || ""
    );

    if (newDate === null) {
        return;
    }

    const newTime = prompt(
        "Enter new time (HH:MM):",
        task.time || ""
    );

    if (newTime === null) {
        return;
    }

    const newCategory = prompt(
        "Enter category (Study, Work, Personal, Shopping, Other):",
        task.category || "Other"
    );

    if (newCategory === null) {
        return;
    }

    const allowedCategories = [
        "Study",
        "Work",
        "Personal",
        "Shopping",
        "Other"
    ];

    const category = allowedCategories.find(
        item => item.toLowerCase() === newCategory.trim().toLowerCase()
    );

    if (!category) {
        alert("Please enter a valid category.");
        return;
    }

    await updateTask(task, {
        name: newName.trim(),
        done: Boolean(task.done),
        date: newDate || null,
        time: newTime || null,
        priority: task.priority || "Medium",
        category: task.category || "other",
        notes: task.notes || ""
    });

});

        newTask.appendChild(editBtn);


        // ==================================
        // DELETE BUTTON
        // ==================================

        const deleteBtn = document.createElement("button");

        deleteBtn.textContent = "Delete";

        deleteBtn.addEventListener("click", async function() {

            const confirmDelete = confirm(
                "Are you sure you want to delete this task?"
            );

            if (!confirmDelete) {
                return;
            }

            try {

                const response = await fetch(
                    "/api/tasks/" + task.id,
                    {
                        method: "DELETE"
                    }
                );

                if (!response.ok) {
                    throw new Error("Delete failed");
                }

                await loadTasks();

            } catch (error) {

                console.error(error);
                alert("Could not delete task.");

            }

        });

        newTask.appendChild(deleteBtn);

        // Add task to list
        taskList.appendChild(newTask);

    });

    updateCounts();
}


// ==========================================
// 4. UPDATE TASK IN DATABASE
// ==========================================

async function updateTask(task, updatedData) {

    try {

        const response = await fetch(
            "/api/tasks/" + task.id,
            {
                method: "PUT",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(updatedData)
            }
        );

        if (!response.ok) {
            throw new Error("Update failed");
        }

        await loadTasks();

    } catch (error) {

        console.error(error);
        alert("Could not update task.");

        await loadTasks();

    }
}


// ==========================================
// 5. UPDATE TASK COUNTS
// ==========================================

function updateCounts() {

    const total = tasks.length;

    const completed = tasks.filter(function(task) {
        return Boolean(task.done);
    }).length;

    const pending = total - completed;

    allCount.textContent = total;
    completedCount.textContent = completed;
    pendingCount.textContent = pending;

    const progressText = document.getElementById("progressText");
const progressFill = document.getElementById("progressFill");

const percentage = total === 0
    ? 0
    : Math.round((completed / total) * 100);

progressText.textContent = percentage + "% Completed";
progressFill.style.width = percentage + "%";

}


 // ==========================================
// 6. ADD NEW TASK
// ==========================================

addTaskBtn.addEventListener("click", async function() {

    const name = taskInput.value.trim();
    const date = taskDate.value;
    const time = taskTime.value;
    const notes = taskNotes.value.trim();

    const priority = taskPriority.value || "Medium";
    const category = taskCategory.value || "Other";

    if (!name) {
        alert("Please enter a task!");
        return;
    }

    try {

        const response = await fetch("/api/tasks", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                name: name,
                date: date,
                time: time,
                priority: priority,
                category: category,
                notes: notes
            })

        });

        if (!response.ok) {
            throw new Error("Could not add task");
        }

        taskInput.value = "";
        taskNotes.value = "";
        taskDate.value = "";
        taskTime.value = "";
        taskPriority.value = "Medium";
        taskCategory.value = "Study";

        await loadTasks();

    } catch (error) {

        console.error(error);
        alert("Could not add task.");

    }

});

// ==========================================
// 7. TASK FILTERS
// ==========================================

allBtn.addEventListener("click", function() {
    currentFilter = "all";
    displayTasks();
});

pendingBtn.addEventListener("click", function() {
    currentFilter = "pending";
    displayTasks();
});

completedBtn.addEventListener("click", function() {
    currentFilter = "completed";
    displayTasks();
});

document.getElementById("deadlineFilter")
    .addEventListener("change", displayTasks);

// ==========================================
// 8. TASK SEARCH
// ==========================================

searchInput.addEventListener("input", function() {

    displayTasks();

});

// Category filter event
categoryFilter.addEventListener("change", function() {
    displayTasks();
});

// Task sorting event
sortTasks.addEventListener("change", function() {
    displayTasks();
});

// ==========================================
// 9. SERVICE WORKER REGISTRATION
// ==========================================

if ("serviceWorker" in navigator) {

    window.addEventListener("load", async function() {

        try {

            await navigator.serviceWorker.register(
                "/service-worker.js"
            );

            console.log("DailyTask Service Worker installed!");

        } catch (error) {

            console.error(
                "Service Worker registration failed:",
                error
            );

        }

    });

}


// ==========================================
// 10. CONVERT VAPID PUBLIC KEY
// ==========================================

function urlBase64ToUint8Array(base64String) {

    const padding = "=".repeat(
        (4 - base64String.length % 4) % 4
    );

    const base64 = (
        base64String + padding
    )
        .replace(/-/g, "+")
        .replace(/_/g, "/");

    const rawData = window.atob(base64);

    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; i++) {

        outputArray[i] = rawData.charCodeAt(i);

    }

    return outputArray;

}


// ==========================================
// 11. ENABLE PUSH NOTIFICATIONS
// ==========================================

enableNotificationsBtn.addEventListener(
    "click",
    async function() {

        try {

            if (!("serviceWorker" in navigator) ||
                !("PushManager" in window)) {

                alert("Push notifications are not supported.");
                return;

            }

            const permission = await Notification.requestPermission();

            if (permission !== "granted") {

                alert("Notification permission was not granted.");
                return;

            }

            const registration =
                await navigator.serviceWorker.ready;


            // Get VAPID public key from server
            const keyResponse = await fetch(
                "/api/vapid-public-key"
            );

            if (!keyResponse.ok) {
                throw new Error("Could not get VAPID public key");
            }

            const vapidPublicKey = await keyResponse.text();


            // Check existing subscription
            let subscription =
                await registration.pushManager.getSubscription();


            // Create subscription if not available
            if (!subscription) {

                subscription =
                    await registration.pushManager.subscribe({

                        userVisibleOnly: true,

                        applicationServerKey:
                            urlBase64ToUint8Array(vapidPublicKey)

                    });

            }


            // Save subscription in database
            const response = await fetch(
                "/api/subscribe",
                {

                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify(subscription)

                }
            );

            if (!response.ok) {
                throw new Error("Could not save subscription");
            }

            alert("Notifications enabled successfully!");

            console.log("Push subscription saved!");

        } catch (error) {

            console.error(
                "Notification error:",
                error
            );

            alert("Could not enable notifications.");

        }

    }
);


// ==========================================
// 12. LOAD TASKS WHEN PAGE OPENS
// ==========================================

loadTasks();

// ==========================================
// MONTHLY CALENDAR
// ==========================================

let calendarDate = new Date();
let selectedCalendarDate = null;

function displayCalendar() {

    const calendarDays = document.getElementById("calendarDays");
    const calendarMonth = document.getElementById("calendarMonth");

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    calendarMonth.textContent = calendarDate.toLocaleDateString(
        "en-US",
        {
            month: "long",
            year: "numeric"
        }
    );

    calendarDays.innerHTML = "";

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Empty spaces before the first day
    for (let i = 0; i < firstDay; i++) {

        const emptyDay = document.createElement("div");
        emptyDay.classList.add("calendar-day");

        calendarDays.appendChild(emptyDay);
    }

    // Display all dates
    for (let day = 1; day <= daysInMonth; day++) {

        const dateCell = document.createElement("div");
        dateCell.classList.add("calendar-day");

        const dateLabel = document.createElement("span");

        dateLabel.textContent = day;
        dateLabel.classList.add("calendar-date");

        dateCell.appendChild(dateLabel);

        // Display tasks scheduled for this date
const formattedDate =
    year + "-" +
    String(month + 1).padStart(2, "0") + "-" +
    String(day).padStart(2, "0");

const dayTasks = tasks.filter(function(task) {
    return task.date === formattedDate;
});

// Highlight dates containing tasks
if (dayTasks.length > 0) {
    dateCell.classList.add("has-tasks");
}

dayTasks.slice(0, 2).forEach(function(task) {
    const taskLabel = document.createElement("span");

    taskLabel.textContent = task.name;

    // Show task details on hover
taskLabel.title =
    "Priority: " + (task.priority || "Medium") +
    "\nCategory: " + (task.category || "Other") +
    "\nTime: " + (task.time || "Not set");
    taskLabel.classList.add("calendar-task");

    const priority = (task.priority || "Medium").toLowerCase();

    taskLabel.classList.add("priority-" + priority);

    if (task.done) {
        taskLabel.classList.add("completed-event");
    }

    dateCell.appendChild(taskLabel);
});

// Show remaining task count
if (dayTasks.length > 2) {
    const moreLabel = document.createElement("span");

    moreLabel.textContent = "+" + (dayTasks.length - 2) + " more";
    moreLabel.classList.add("calendar-more");

    dateCell.appendChild(moreLabel);
}

        const currentDate = new Date(year, month, day);

        // Highlight weekends
const dayOfWeek = currentDate.getDay();

if (dayOfWeek === 0 || dayOfWeek === 6) {
    dateCell.classList.add("weekend");
}

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (currentDate.getTime() === today.getTime()) {
            dateCell.classList.add("today");
        }

      dateCell.addEventListener("click", function() {
    selectedCalendarDate = year + "-" +
        String(month + 1).padStart(2, "0") + "-" +
        String(day).padStart(2, "0");

    displayCalendar();
    displaySelectedDateTasks();
});

        if (selectedCalendarDate ===
            year + "-" +
            String(month + 1).padStart(2, "0") + "-" +
            String(day).padStart(2, "0")) {

            dateCell.classList.add("selected");
        }

        calendarDays.appendChild(dateCell);
    }
    // Refresh selected date task details
    displaySelectedDateTasks();
}

// Previous month
document.getElementById("prevMonth").addEventListener("click", function() {

    calendarDate.setMonth(calendarDate.getMonth() - 1);
    selectedCalendarDate = null;
    displayCalendar();

});

// Next month
document.getElementById("nextMonth").addEventListener("click", function() {
    calendarDate.setMonth(calendarDate.getMonth() + 1)
    selectedCalendarDate = null;
    displayCalendar();
});

// Return to the current month
document.getElementById("todayBtn").addEventListener("click", function() {
    calendarDate = new Date();
    displayCalendar();
});

// Initial calendar display
displayCalendar();

// ==========================================
// SELECTED DATE TASKS
// ==========================================

function displaySelectedDateTasks() {
    const title = document.getElementById("selectedDateTitle");
    const list = document.getElementById("selectedDateTaskList");

    if (!title || !list) return;

    if (!selectedCalendarDate) {
        title.textContent = "Select a date";
        list.innerHTML = "";
        return;
    }

    const selectedDate = new Date(selectedCalendarDate + "T00:00:00");

    title.textContent = selectedDate.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    });

    list.innerHTML = "";

    const selectedTasks = tasks.filter(function(task) {
        return task.date === selectedCalendarDate;
    });

    if (selectedTasks.length === 0) {
        const li = document.createElement("li");
        li.textContent = "📅 No tasks scheduled for this date.";
        li.classList.add("no-tasks-message");
        list.appendChild(li);
        return;
    }

    selectedTasks.forEach(function(task) {
        const li = document.createElement("li");

        li.textContent = task.name +
            (task.done ? " (Completed)" : " (Pending)");

        list.appendChild(li);
    });
}

// Clear selected calendar date
document.getElementById("clearDateSelection")
    .addEventListener("click", function() {
        selectedCalendarDate = null;
        displayCalendar();
    });

// Scroll to the main task list
document.getElementById("showSelectedDateTasks")
    .addEventListener("click", function() {
        if (!selectedCalendarDate) {
            alert("Please select a date first!");
            return;
        }

        document.getElementById("taskList").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

    // ==========================================
// IN-WEBSITE BACKUP REMINDERS
// ==========================================

const websiteReminder = document.getElementById("websiteReminder");
const websiteReminderMessage = document.getElementById("websiteReminderMessage");
const closeWebsiteReminder = document.getElementById("closeWebsiteReminder");

let activeReminderId = null;

function checkWebsiteReminders() {

    // Use backup only when browser permission is unavailable
    if ("Notification" in window &&
        Notification.permission === "granted") {
        return;
    }

    const now = new Date();

    const dueTask = tasks.find(function(task) {

        if (task.done || !task.date || !task.time) {
            return false;
        }

        const dueDate = new Date(task.date + "T" + task.time);

        const reminderKey = "dailyTaskReminder_" + task.id;
        const alreadyShown = localStorage.getItem(reminderKey);

        return dueDate <= now && !alreadyShown;
    });

    if (!dueTask || activeReminderId !== null) {
        return;
    }

    activeReminderId = dueTask.id;

    websiteReminderMessage.textContent =
        "Time to complete: " + dueTask.name;

    websiteReminder.style.display = "block";

    localStorage.setItem(
        "dailyTaskReminder_" + dueTask.id,
        "shown"
    );
}

// Check reminders every 15 seconds
setInterval(checkWebsiteReminders, 15000);

// Check when tasks are loaded
const originalLoadTasks = loadTasks;

closeWebsiteReminder.addEventListener("click", function() {
    websiteReminder.style.display = "none";
    activeReminderId = null;
});