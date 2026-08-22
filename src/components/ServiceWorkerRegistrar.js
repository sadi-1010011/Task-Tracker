"use client";

import { useEffect } from "react";
import { startReminderLoop, stopReminderLoop } from "@/lib/reminderService";

export default function ServiceWorkerRegistrar() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV === "production") {
        navigator.serviceWorker
          .register("/sw.js")
          .then((registration) => {
            console.log("SW registered:", registration.scope);
          })
          .catch((err) => {
            console.log("SW registration failed:", err);
          });
      } else {
        // In development, register SW only for notification support (no caching)
        navigator.serviceWorker
          .register("/sw.js")
          .then((registration) => {
            console.log("SW registered (dev, notifications only):", registration.scope);
          })
          .catch((err) => {
            console.log("SW registration failed:", err);
          });
      }
    }

    // Start the reminder checking loop
    startReminderLoop();

    return () => {
      stopReminderLoop();
    };
  }, []);

  return null;
}
