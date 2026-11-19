
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const CAMERA_URL = `${API_BASE_URL}/api/cameras`;

async function cameraRequest(endpoint, options = {}) {
  const token = sessionStorage.getItem("campusshield_token");

  const response = await fetch(`${CAMERA_URL}${endpoint}`, {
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
        : `Camera request failed with status ${response.status}`
    );
  }

  return data;
}

// Get camera sources visible to the logged-in user.
export function getCameraSources(includeInactive = false) {
  const params = includeInactive ? "?include_inactive=true" : "";
  return cameraRequest(params);
}

// Add a camera source (Admin only).
export function createCameraSource(cameraData) {
  return cameraRequest("", {
    method: "POST",
    body: JSON.stringify(cameraData),
  });
}

// Update camera details (Admin only).
export function updateCameraSource(cameraId, cameraData) {
  return cameraRequest(`/${cameraId}`, {
    method: "PATCH",
    body: JSON.stringify(cameraData),
  });
}

// Activate or deactivate a camera (Admin only).
export function updateCameraStatus(cameraId, isActive) {
  return cameraRequest(
    `/${cameraId}/status?is_active=${isActive}`,
    { method: "PATCH" }
  );
}

// Fetch one authenticated JPEG frame from a running camera.
export async function getCameraFrame(cameraId) {
  const token = sessionStorage.getItem("campusshield_token");

  const response = await fetch(
    `${CAMERA_URL}/${cameraId}/frame`,
    {
      method: "GET",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));

    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : `Unable to fetch camera frame (${response.status})`
    );
  }

  return response.blob();
}

// Start webcam monitoring.
export function startCameraMonitoring(cameraId) {
  return cameraRequest(`/${cameraId}/start`, {
    method: "POST",
  });
}

// Stop webcam monitoring.
export function stopCameraMonitoring(cameraId) {
  return cameraRequest(`/${cameraId}/stop`, {
    method: "POST",
  });
}

// Get the current camera runtime status.
export function getCameraRuntime(cameraId) {
  return cameraRequest(`/${cameraId}/runtime`);
}


// ============================================================
// AI ALERT HUMAN VERIFICATION
// ============================================================

// List AI-generated alerts visible to Admin/Security.
export function getAIAlerts(alertStatus = "") {
  const params = alertStatus
    ? `?status=${encodeURIComponent(alertStatus)}`
    : "";

  return cameraRequest(`/ai-alerts${params}`);
}

// Record a human verification decision.
export function verifyAIAlert(alertId, decision, notes = "") {
  return cameraRequest(`/ai-alerts/${alertId}/verify`, {
    method: "PATCH",
    body: JSON.stringify({
      status: decision,
      notes,
    }),
  });
}

// Fetch a private AI snapshot using the logged-in user's token.
export async function getAIAlertSnapshot(alertId) {
  const token = sessionStorage.getItem("campusshield_token");

  const response = await fetch(
    `${CAMERA_URL}/ai-alerts/${alertId}/snapshot`,
    {
      method: "GET",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));

    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : `Unable to load AI snapshot (${response.status})`
    );
  }

  return response.blob();
}
