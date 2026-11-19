
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

async function analyticsRequest(endpoint) {
  const token = sessionStorage.getItem("campusshield_token");

  const response = await fetch(
    `${API_BASE_URL}/api/analytics${endpoint}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : "Unable to load analytics."
    );
  }

  return data;
}

export function getAdminSummary() {
  return analyticsRequest("/admin-summary");
}

export function getAdminAnalytics() {
  return analyticsRequest("/admin-analytics");
}

export function getDepartmentSummary() {
  return analyticsRequest("/department-summary");
}
