
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const AUTH_URL = `${API_BASE_URL}/api/auth`;

// Save authentication token for the current browser session.
export function saveToken(token) {
  sessionStorage.setItem("campusshield_token", token);
}

// Retrieve the saved token.
export function getToken() {
  return sessionStorage.getItem("campusshield_token");
}

// Remove authentication information.
export function logout() {
  sessionStorage.removeItem("campusshield_token");
  sessionStorage.removeItem("campusshield_user");
}

// Make authenticated API requests.
async function authRequest(endpoint, options = {}) {
  const token = getToken();

  const response = await fetch(`${AUTH_URL}${endpoint}`, {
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
        : "Something went wrong. Please try again."
    );
  }

  return data;
}

// Register a student or lecturer.
export async function registerUser(userData) {
  return authRequest("/register", {
    method: "POST",
    body: JSON.stringify(userData),
  });
}

// Login using username or email.
export async function loginUser(username, password) {
  const data = await authRequest("/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });

  saveToken(data.access_token);
  sessionStorage.setItem("campusshield_user", JSON.stringify(data.user));

  return data;
}

// Get the currently authenticated user's profile.
export async function getCurrentUser() {
  return authRequest("/me");
}
