
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const INCIDENT_URL = `${API_BASE_URL}/api/incidents`;

async function incidentRequest(endpoint, options = {}) {
  const token = sessionStorage.getItem("campusshield_token");

  const response = await fetch(`${INCIDENT_URL}${endpoint}`, {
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

// Fetch incidents visible to the logged-in user.
export function getIncidents() {
  return incidentRequest("");
}

// Fetch one incident.
export function getIncident(incidentId) {
  return incidentRequest(`/${incidentId}`);
}

// Submit a complaint or emergency SOS.
export function createIncident(incidentData) {
  return incidentRequest("", {
    method: "POST",
    body: JSON.stringify(incidentData),
  });
}
// Submit an emergency SOS without requiring complaint form fields.
export function createEmergencySOS(locationData = {}) {
  return incidentRequest("/sos", {
    method: "POST",
    body: JSON.stringify(locationData),
  });
}

// Assign an incident to a department.
export function assignIncident(incidentId, assignmentData) {
  return incidentRequest(`/${incidentId}/assign`, {
    method: "PATCH",
    body: JSON.stringify(assignmentData),
  });
}

// Update incident status.
export function updateIncidentStatus(incidentId, statusData) {
  return incidentRequest(`/${incidentId}/status`, {
    method: "PATCH",
    body: JSON.stringify(statusData),
  });
}

// Retrieve the complete incident history.
export function getIncidentHistory(incidentId) {
  return incidentRequest(`/${incidentId}/history`);
}


export function getIncidentAIRecommendation(complaintData) {
  return incidentRequest("/ai-recommendation", {
    method: "POST",
    body: JSON.stringify(complaintData),
  });
}
