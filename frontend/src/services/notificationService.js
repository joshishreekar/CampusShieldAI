
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const NOTIFICATION_URL = `${API_BASE_URL}/api/notifications`;

async function notificationRequest(endpoint, options = {}) {
  const token = sessionStorage.getItem("campusshield_token");

  const response = await fetch(`${NOTIFICATION_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : `Request failed with status ${response.status}`
    );
  }

  return data;
}

// Fetch notifications belonging to the logged-in department.
export function getNotifications() {
  return notificationRequest("");
}

// Fetch unread notification count.
export function getUnreadNotificationCount() {
  return notificationRequest("/unread-count");
}

// Mark an individual notification as read.
export function markNotificationAsRead(notificationId) {
  return notificationRequest(`/${notificationId}/read`, {
    method: "PATCH",
  });
}
