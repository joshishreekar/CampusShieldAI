
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

async function userRequest(endpoint, options = {}) {
  const token = sessionStorage.getItem("campusshield_token");

  const response = await fetch(`${API_BASE_URL}/api/users${endpoint}`, {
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

export function getUsers(role = "") {
  const query = role ? `?role=${encodeURIComponent(role)}` : "";
  return userRequest(query);
}

export function createLecturer(userData) {
  return userRequest("/lecturers", {
    method: "POST",
    body: JSON.stringify(userData),
  });
}

export function updateUser(userId, userData) {
  return userRequest(`/${userId}`, {
    method: "PATCH",
    body: JSON.stringify(userData),
  });
}

export function updateUserStatus(userId, isActive) {
  return userRequest(`/${userId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ is_active: isActive }),
  });
}
