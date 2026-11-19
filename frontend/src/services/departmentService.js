
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

async function departmentRequest(url, options = {}) {
  const token = sessionStorage.getItem("campusshield_token");

  const response = await fetch(`${API_BASE_URL}${url}`, {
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

// Get departments
export function getDepartments(includeInactive = false) {
  return departmentRequest(
    `/api/departments?include_inactive=${includeInactive}`
  );
}

// Create department
export function createDepartment(departmentData) {
  return departmentRequest("/api/departments", {
    method: "POST",
    body: JSON.stringify(departmentData),
  });
}

// Update department
export function updateDepartment(departmentId, departmentData) {
  return departmentRequest(`/api/departments/${departmentId}`, {
    method: "PATCH",
    body: JSON.stringify(departmentData),
  });
}

// Activate or deactivate department
export function updateDepartmentStatus(departmentId, isActive) {
  return departmentRequest(`/api/departments/${departmentId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ is_active: isActive }),
  });
}

// Create department login account
export function createDepartmentAccount(accountData) {
  return departmentRequest("/api/auth/departments/create-account", {
    method: "POST",
    body: JSON.stringify(accountData),
  });
}



// Get login accounts for a department
export function getDepartmentAccounts(departmentId) {
  return departmentRequest(
    `/api/departments/${departmentId}/accounts`
  );
}
