// Client-only helpers: anonymous customer identity (no login) + notifications.
// A random id in localStorage lets us track "my orders" across visits.

export function getCustomerId() {
  if (typeof window === "undefined") return null;
  let id = localStorage.getItem("jiakbeng_customer");
  if (!id) {
    id = "c_" + Math.random().toString(36).slice(2, 10);
    localStorage.setItem("jiakbeng_customer", id);
  }
  return id;
}

export function ensureNotifyPermission() {
  try {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  } catch {}
}

export function notify(title, body) {
  try {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body, icon: "/favicon.ico" });
      return;
    }
  } catch {}
}

// Human-friendly copy for each order status.
export const STATUS_META = {
  new: { label: "Order placed", emoji: "🧾", note: "Waiting for the kitchen to accept." },
  accepted: { label: "Preparing", emoji: "👨‍🍳", note: "Your food is being made!" },
  done: { label: "Ready to collect", emoji: "🎉", note: "Come pick it up!" },
  rejected: { label: "Order declined", emoji: "❌", note: "Sorry, the kitchen couldn't take this order." },
};
