const REMINDERS_KEY = "task_tracker_reminders_log";

/**
 * Request browser notification permission.
 * Returns true if granted.
 */
export async function requestNotificationPermission() {
  if (!("Notification" in window)) {
    console.warn("Notifications not supported in this browser");
    return false;
  }

  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;

  const result = await Notification.requestPermission();
  return result === "granted";
}

/**
 * Show a notification via the Service Worker (works in background)
 * or fallback to the Notification API.
 */
async function showNotification(title, options = {}) {
  try {
    const registration = await navigator.serviceWorker?.ready;
    if (registration) {
      await registration.showNotification(title, {
        icon: "/icons/icon-192x192.png",
        badge: "/icons/icon-192x192.png",
        vibrate: [200, 100, 200],
        tag: options.tag || `reminder-${Date.now()}`,
        renotify: true,
        ...options,
      });
      return;
    }
  } catch (e) {
    // Fallback below
  }

  // Fallback: direct Notification API
  if (Notification.permission === "granted") {
    new Notification(title, {
      icon: "/icons/icon-192x192.png",
      ...options,
    });
  }
}

/**
 * Check all tasks for due reminders and fire notifications.
 * This reads directly from localStorage to work independently.
 */
export function checkAndFireReminders() {
  if (typeof window === "undefined") return;
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  const stored = localStorage.getItem("task_tracker_tasks");
  if (!stored) return;

  let tasks;
  try {
    tasks = JSON.parse(stored);
  } catch {
    return;
  }

  const now = Date.now();
  let needsSave = false;

  tasks.forEach((task) => {
    if (!task.reminder || !task.reminder.enabled) return;
    if (!task.reminder.dateTime) return;

    const reminderTime = new Date(task.reminder.dateTime).getTime();
    if (isNaN(reminderTime)) return;

    // Check if reminder is due (within the last 60 seconds to avoid missed checks)
    if (reminderTime <= now && reminderTime > now - 60000) {
      // Don't re-fire if already fired for non-repeating
      if (task.reminder.lastFired) {
        const lastFired = new Date(task.reminder.lastFired).getTime();
        if (Math.abs(lastFired - reminderTime) < 60000) return;
      }

      // Fire notification
      const bodyParts = [];
      if (task.description) bodyParts.push(task.description);
      if (task.reminder.repeat !== "never") {
        const repeatLabel = { everyday: "Daily", every_week: "Weekly", every_month: "Monthly" };
        bodyParts.push(`🔁 ${repeatLabel[task.reminder.repeat] || ""} reminder`);
      }

      showNotification(`🔔 ${task.title}`, {
        body: bodyParts.join("\n") || "Task reminder",
        tag: `reminder-${task.id}`,
        data: { taskId: task.id },
      });

      task.reminder.lastFired = new Date().toISOString();

      // Handle repeat
      if (task.reminder.repeat === "never") {
        task.reminder.enabled = false;
      } else {
        const nextDate = new Date(task.reminder.dateTime);
        switch (task.reminder.repeat) {
          case "everyday":
            nextDate.setDate(nextDate.getDate() + 1);
            break;
          case "every_week":
            nextDate.setDate(nextDate.getDate() + 7);
            break;
          case "every_month":
            nextDate.setMonth(nextDate.getMonth() + 1);
            break;
        }
        task.reminder.dateTime = nextDate.toISOString();
      }

      needsSave = true;
    }
  });

  if (needsSave) {
    localStorage.setItem("task_tracker_tasks", JSON.stringify(tasks));
  }
}

let reminderInterval = null;

/**
 * Start the reminder checking loop (every 30 seconds).
 */
export function startReminderLoop() {
  if (reminderInterval) return;
  // Check immediately on start
  checkAndFireReminders();
  reminderInterval = setInterval(checkAndFireReminders, 30000);
}

/**
 * Stop the reminder checking loop.
 */
export function stopReminderLoop() {
  if (reminderInterval) {
    clearInterval(reminderInterval);
    reminderInterval = null;
  }
}
