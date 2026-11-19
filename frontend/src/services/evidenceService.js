
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function getAuthHeaders() {
  const token = sessionStorage.getItem("campusshield_token");

  return token
    ? { Authorization: `Bearer ${token}` }
    : {};
}

async function handleEvidenceResponse(response) {
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));

    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : `Evidence request failed (${response.status})`
    );
  }

  return response.json();
}

export async function uploadIncidentEvidence(incidentId, file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(
    `${API_BASE_URL}/api/evidence/incidents/${incidentId}`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: formData,
    }
  );

  return handleEvidenceResponse(response);
}

export async function getIncidentEvidence(incidentId) {
  const response = await fetch(
    `${API_BASE_URL}/api/evidence/incidents/${incidentId}`,
    {
      headers: getAuthHeaders(),
    }
  );

  return handleEvidenceResponse(response);
}

export async function getEvidenceFileBlob(evidenceId) {
  const response = await fetch(
    `${API_BASE_URL}/api/evidence/${evidenceId}/file`,
    {
      headers: getAuthHeaders(),
    }
  );

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));

    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : `Unable to retrieve evidence (${response.status})`
    );
  }

  return response.blob();
}
