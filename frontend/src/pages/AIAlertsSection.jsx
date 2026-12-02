	
import { useCallback, useEffect, useState } from "react";
import {
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Image as ImageIcon,
  Clock3,
  MapPin,
  Camera,
  Eye,
  X,
} from "lucide-react";

import {
  getAIAlerts,
  getAIAlertSnapshot,
  verifyAIAlert,
} from "../services/cameraService";

function formatDate(value) {
  if (!value) return "Not available";

  return new Date(value).toLocaleString();
}

function formatAlertType(type) {
  const labels = {
    crowd: "Crowd Threshold Alert",
    fire: "Fire Detection Alert",
    smoke: "Smoke Detection Alert",
    fighting: "Possible Fighting Detected",
    electrical_hazard: "Possible Electrical Hazard",
    fall: "Possible Fall Detected",
  };

  return labels[type] || "AI Safety Alert";
}

function StatusBadge({ status }) {
  const styles = {
    pending: "bg-amber-100 text-amber-800",
    confirmed: "bg-green-100 text-green-800",
    false_positive: "bg-red-100 text-red-800",
    escalated: "bg-blue-100 text-blue-800",
  };

  const labels = {
    pending: "Pending Review",
    confirmed: "Confirmed",
    false_positive: "False Positive",
    escalated: "Escalated",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
        styles[status] || "bg-slate-100 text-slate-700"
      }`}
    >
      {labels[status] || status}
    </span>
  );
}

export default function AIAlertsSection() {
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [selectedAlert, setSelectedAlert] = useState(null);
  const [snapshotUrl, setSnapshotUrl] = useState("");
  const [snapshotLoading, setSnapshotLoading] = useState(false);
  const [snapshotError, setSnapshotError] = useState("");

  const [notes, setNotes] = useState("");
  const [reviewingId, setReviewingId] = useState(null);

  const loadAlerts = useCallback(async (refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const data = await getAIAlerts(filter);
      setAlerts(data.alerts || []);
    } catch (err) {
      setError(err.message || "Unable to load AI alerts.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  // Release temporary snapshot URLs when the selected alert changes
  // or this page is unmounted.
  useEffect(() => {
    return () => {
      if (snapshotUrl) {
        URL.revokeObjectURL(snapshotUrl);
      }
    };
  }, [snapshotUrl]);

  async function openSnapshot(alert) {
    setSelectedAlert(alert);
    setSnapshotLoading(true);
    setSnapshotError("");
    setSnapshotUrl("");
    setNotes("");

    try {
      const blob = await getAIAlertSnapshot(alert.id);
      const url = URL.createObjectURL(blob);
      setSnapshotUrl(url);
    } catch (err) {
      setSnapshotError(
        err.message || "Unable to load the private snapshot."
      );
    } finally {
      setSnapshotLoading(false);
    }
  }

  function closeSnapshot() {
    setSelectedAlert(null);
    setSnapshotError("");
    setSnapshotUrl("");
    setNotes("");
  }

  async function handleVerification(decision) {
    if (!selectedAlert) return;

    const alertId = selectedAlert.id;

    try {
      setReviewingId(alertId);
      setError("");
      setMessage("");

      const result = await verifyAIAlert(
        alertId,
        decision,
        notes
      );

      setMessage(result.message || "Review saved successfully.");

      closeSnapshot();
      await loadAlerts(true);
    } catch (err) {
      setError(err.message || "Unable to save the review.");
    } finally {
      setReviewingId(null);
    }
  }

  const pendingCount = alerts.filter(
    (alert) => alert.status === "pending"
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-blue-900">
            <ShieldCheck size={24} />
            <span className="text-sm font-bold uppercase tracking-wide">
              AI Safety Review
            </span>
          </div>

          <h2 className="text-2xl font-bold text-slate-900">
            AI Alert Verification
          </h2>

          <p className="mt-1 text-sm text-slate-600">
            Review AI-generated safety alerts and verify them before
            any further action.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadAlerts(true)}
          disabled={refreshing || loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
              <Clock3 size={21} />
            </div>
            <div>
              <p className="text-sm text-slate-500">
                Pending in current view
              </p>
              <p className="text-2xl font-bold text-slate-900">
                {filter === "pending" ? pendingCount : "—"}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-800">
              <Camera size={21} />
            </div>
            <div>
              <p className="text-sm text-slate-500">
                Alerts displayed
              </p>
              <p className="text-2xl font-bold text-slate-900">
                {alerts.length}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-green-50 p-3 text-green-700">
              <ShieldCheck size={21} />
            </div>
            <div>
              <p className="text-sm text-slate-500">
                Review access
              </p>
              <p className="text-lg font-bold text-slate-900">
                Admin / Security
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {[
          ["pending", "Pending"],
          ["confirmed", "Confirmed"],
          ["false_positive", "False Positive"],
          ["escalated", "Escalated"],
          ["", "All Alerts"],
        ].map(([value, label]) => (
          <button
            key={value || "all"}
            type="button"
            onClick={() => setFilter(value)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              filter === value
                ? "bg-blue-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {message && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm font-medium text-green-800">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Alert list */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          Loading AI alerts...
        </div>
      ) : alerts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto mb-3 w-fit rounded-full bg-slate-100 p-4 text-slate-500">
            <ShieldCheck size={28} />
          </div>
          <h3 className="font-bold text-slate-900">
            No AI alerts found
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Alerts matching this filter will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">
                      AI Alert #{alert.id}
                    </span>
                    <StatusBadge status={alert.status} />
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">
                    {formatAlertType(alert.alert_type)}
                  </h3>

                  <p className="mt-1 text-sm text-slate-600">
                    {alert.camera_name}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openSnapshot(alert)}
                  disabled={!alert.snapshot_available}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  <Eye size={16} />
                  Review Alert
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {alert.alert_type === "crowd" && (
                  <> 
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">People detected</p>
                      <p className="mt-1 text-xl font-bold text-slate-900">
                        {alert.detected_count}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Configured threshold</p>
                      <p className="mt-1 text-xl font-bold text-slate-900">
                        {alert.threshold}
                      </p>
                    </div>
                  </>
                )}
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Alert category</p>
                  <p className="mt-1 font-bold text-slate-900">
                    {formatAlertType(alert.alert_type)}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={14} />
                  {alert.camera_location || "Location not specified"}
                </span>
                <span>{formatDate(alert.created_at)}</span>
              </div>

              {alert.reviewed_by && (
                <div className="mt-3 border-t border-slate-100 pt-3 text-sm text-slate-600">
                  Reviewed by <strong>{alert.reviewed_by}</strong>
                  {alert.verified_at && (
                    <span> on {formatDate(alert.verified_at)}</span>
                  )}
                  {alert.verification_notes && (
                    <p className="mt-1">
                      Notes: {alert.verification_notes}
                    </p>
                  )}
                </div>
              )}

              {!alert.snapshot_available && (
                <p className="mt-3 text-xs text-amber-700">
                  No snapshot is available for this alert.
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Private snapshot review dialog */}
      {selectedAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4">
          <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Review AI Alert #{selectedAlert.id}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedAlert.camera_name}
                </p>
              </div>

              <button
                type="button"
                onClick={closeSnapshot}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close review"
              >
                <X size={21} />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div className="rounded-xl bg-slate-50 p-4">
                <div className="flex flex-wrap gap-5 text-sm">
                  <span>
                    Alert category:{" "}
                    <strong>{formatAlertType(selectedAlert.alert_type)}</strong>
                  </span>
                  {selectedAlert.alert_type === "crowd" && (
                    <>
                      <span>
                        People detected:{" "}
                        <strong>{selectedAlert.detected_count}</strong>
                      </span>
                      <span>
                        Threshold:{" "}
                        <strong>{selectedAlert.threshold}</strong>
                      </span>
                    </>
                  )}
                  <span>
                    <StatusBadge status={selectedAlert.status} />
                  </span>
                </div>
              </div>

              <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-xl bg-slate-950">
                {snapshotLoading ? (
                  <p className="text-sm text-white">
                    Loading private snapshot...
                  </p>
                ) : snapshotError ? (
                  <div className="p-6 text-center text-sm text-red-300">
                    <ImageIcon className="mx-auto mb-2" />
                    {snapshotError}
                  </div>
                ) : snapshotUrl ? (
                  <img
                    src={snapshotUrl}
                    alt={`AI alert ${selectedAlert.id} snapshot`}
                    className="max-h-[55vh] w-full object-contain"
                  />
                ) : (
                  <p className="text-sm text-white">
                    Snapshot unavailable.
                  </p>
                )}
              </div>

              {selectedAlert.status === "pending" && (
                <>
                  <div>
                    <label
                      htmlFor="ai-verification-notes"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Review notes (optional)
                    </label>

                    <textarea
                      id="ai-verification-notes"
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      maxLength={2000}
                      rows={3}
                      placeholder="Describe what you observed in the snapshot..."
                      className="w-full rounded-xl border border-slate-300 p-3 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                    <p className="mt-1 text-right text-xs text-slate-400">
                      {notes.length}/2000
                    </p>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => handleVerification("confirmed")}
                      disabled={
                        reviewingId !== null ||
                        snapshotLoading ||
                        !snapshotUrl
                      }
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-3 text-sm font-bold text-white hover:bg-green-800 disabled:opacity-50"
                    >
                      <CheckCircle2 size={18} />
                      {reviewingId === selectedAlert.id
                        ? "Saving..."
                        : "Confirm Alert"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleVerification("false_positive")}
                      disabled={
                        reviewingId !== null ||
                        snapshotLoading ||
                        !snapshotUrl
                      }
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-800 hover:bg-red-100 disabled:opacity-50"
                    >
                      <XCircle size={18} />
                      Mark False Positive
                    </button>
                  </div>
                </>
              )}

              {selectedAlert.status !== "pending" && (
                <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                  This alert has already been reviewed. Its decision
                  cannot be changed here.
                </div>
              )}

              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                Human review records the decision only. It does not
                automatically create an incident or trigger disciplinary
                action.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
