
import { useEffect, useState, useRef } from "react";
import {
  Camera,
  Plus,
  Pencil,
  Power,
  RefreshCw,
  X,
  Video,
  Monitor,
  Wifi,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import {
  getCameraSources,
  createCameraSource,
  updateCameraSource,
  updateCameraStatus,
  getCameraFrame,
  startCameraMonitoring,
  stopCameraMonitoring,
  getCameraRuntime,
} from "../services/cameraService";

const emptyForm = {
  name: "",
  source_type: "webcam",
  device_index: "0",
  source_uri: "",
  location: "",
  description: "",
  crowd_threshold: 5,
};
const sourceLabels = {
  webcam: "Laptop Webcam",
  sample_video: "Sample CCTV Video",
  ip_camera: "IP CCTV / Android Camera",
};

function SourceIcon({ type }) {
  if (type === "webcam") return <Monitor size={20} />;
  if (type === "sample_video") return <Video size={20} />;
  return <Wifi size={20} />;
}


function CameraMonitorPanel({ camera }) {
  const [runtime, setRuntime] = useState(null);
  const [frameUrl, setFrameUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [monitorError, setMonitorError] = useState("");
  const [monitorMessage, setMonitorMessage] = useState("");

  const frameUrlRef = useRef(null);

  // Poll the camera runtime status.
  useEffect(() => {
    let cancelled = false;

    async function refreshRuntime() {
      try {
        const data = await getCameraRuntime(camera.id);

if (!cancelled) {
  setRuntime(data);
  setMonitorError(data.error || "");

  if (data.completion_message) {
    setMonitorMessage(data.completion_message);
  }
}
      } catch (err) {
        if (!cancelled) {
          setMonitorError(err.message || "Unable to check camera status.");
        }
      }
    }

    refreshRuntime();
    const interval = setInterval(refreshRuntime, 2000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [camera.id]);

  // Fetch authenticated JPEG frames only while the camera is running.
  useEffect(() => {
    if (!runtime?.running) {
      return;
    }

    let cancelled = false;
    let inFlight = false;

    async function refreshFrame() {
      if (inFlight || cancelled) return;

      inFlight = true;

      try {
        const blob = await getCameraFrame(camera.id);

        if (cancelled) return;

        const nextUrl = URL.createObjectURL(blob);

        if (frameUrlRef.current) {
          URL.revokeObjectURL(frameUrlRef.current);
        }

        frameUrlRef.current = nextUrl;
        setFrameUrl(nextUrl);
      } catch (err) {
        if (!cancelled) {
          setMonitorError(err.message || "Unable to load camera frame.");
        }
      } finally {
        inFlight = false;
      }
    }

    refreshFrame();
    const interval = setInterval(refreshFrame, 800);

    return () => {
      cancelled = true;
      clearInterval(interval);

      if (frameUrlRef.current) {
        URL.revokeObjectURL(frameUrlRef.current);
        frameUrlRef.current = null;
      }
    };
  }, [camera.id, runtime?.running]);

  async function handleMonitoring(action) {
    try {
      setBusy(true);
      setMonitorError("");
      setMonitorMessage("");

      const result =
        action === "start"
          ? await startCameraMonitoring(camera.id)
          : await stopCameraMonitoring(camera.id);

      setRuntime(result);
      setMonitorMessage(result.message || "Camera updated.");

      if (action === "stop" && result.stopped) {
        setFrameUrl("");
      }
    } catch (err) {
      setMonitorError(err.message || "Camera operation failed.");
    } finally {
      setBusy(false);
    }
  }

  const isRunning = Boolean(runtime?.running);

const supported = [
  "webcam",
  "sample_video",
  "ip_camera",
].includes(camera.source_type);

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-semibold text-slate-800">
            Live Camera Monitoring
          </h4>
          <p className="mt-1 text-xs text-slate-500">
  Runtime: {runtime?.status || camera.status || "unknown"}
  {runtime?.frames_read != null
    ? ` • Frames captured: ${runtime.frames_read}`
    : ""}
</p>

{runtime?.detection_enabled && (
  <div className="mt-2 space-y-1 text-xs text-slate-600">
    <p>
      AI Detection:{" "}
      <span className="font-semibold text-green-700">
        Enabled
      </span>
    </p>
    <p>
      People currently detected:{" "}
      <span className="font-semibold text-slate-900">
        {runtime.person_count ?? 0}
      </span>
    </p>

    <p>
      Configured crowd threshold:{" "}
      <span className="font-semibold text-slate-900">
        {runtime.crowd_threshold ?? camera.crowd_threshold ?? 5}
      </span>
    </p>

    <p>
      Crowd status:{" "}
      <span
        className={`font-semibold ${
          runtime.crowd_detected
            ? "text-red-600"
            : "text-green-700"
        }`}
      >
        {runtime.crowd_detected
          ? "Threshold Reached"
          : "Normal"}
      </span>
    </p>

    <p>
      Objects currently detected:{" "}
      <span className="font-semibold">
        {runtime.detection_count ?? 0}
      </span>
    </p>

    <p>
      Detection frames processed:{" "}
      <span className="font-semibold">
        {runtime.detection_frames_processed ?? 0}
      </span>
    </p>

    {runtime.detections?.length > 0 && (
      <div className="flex flex-wrap gap-2 pt-1">
        {runtime.detections.map((item, index) => (
          <span
            key={`${item.class_name}-${index}`}
            className="rounded-md bg-green-100 px-2 py-1 font-medium text-green-800"
          >
            {item.class_name} (
            {(item.confidence * 100).toFixed(0)}%)
          </span>
        ))}
      </div>
    )}

    {runtime.detection_error && (
      <p className="text-red-600">
        Detection error: {runtime.detection_error}
      </p>
    )}
  </div>
)}
        </div>

        {supported && camera.is_active && (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              handleMonitoring(isRunning ? "stop" : "start")
            }
            className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${
              isRunning
                ? "bg-red-600 hover:bg-red-700"
                : "bg-green-700 hover:bg-green-800"
            }`}
          >
            {busy
              ? "Please wait..."
              : isRunning
                ? "Stop Monitoring"
                : "Start Monitoring"}
          </button>
        )}
      </div>

      {!supported && (
  <p className="mt-3 text-sm text-slate-600">
    IP camera monitoring will be added in a later milestone.
  </p>
)}

      {supported && !camera.is_active && (
        <p className="mt-3 text-sm text-slate-600">
          Activate this camera before starting monitoring.
        </p>
      )}

      {monitorError && (
        <p className="mt-3 text-sm text-red-600">{monitorError}</p>
      )}

      {monitorMessage && (
        <p className="mt-3 text-sm text-green-700">{monitorMessage}</p>
      )}

      {isRunning && (
        <div className="mt-4 overflow-hidden rounded-lg bg-slate-900">
          {frameUrl ? (
            <img
              src={frameUrl}
              alt={`Live preview of ${camera.name}`}
              className="mx-auto max-h-[420px] w-full object-contain"
            />
          ) : (
            <div className="flex min-h-48 items-center justify-center text-sm text-white">
              Waiting for camera frame...
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function CameraManagementSection({ readOnly = false }) {
  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingCamera, setEditingCamera] = useState(null);
  const [form, setForm] = useState(emptyForm);

  async function loadCameras() {
    try {
      setLoading(true);
      setError("");

      const data = await getCameraSources(!readOnly);
      setCameras(data);
    } catch (err) {
      setError(err.message || "Unable to load camera sources.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCameras();
  }, [readOnly]);

  function openCreateForm() {
    setEditingCamera(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(camera) {
    setEditingCamera(camera);
    setForm({
      ...emptyForm,
      name: camera.name,
      location: camera.location || "",
      description: camera.description || "",
      crowd_threshold: camera.crowd_threshold ?? 5,
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingCamera(null);
    setForm(emptyForm);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (editingCamera) {
        await updateCameraSource(editingCamera.id, {
            name: form.name.trim(),
            location: form.location.trim() || null,
            description: form.description.trim() || null,
            crowd_threshold: Number(form.crowd_threshold),
        });
        setSuccess("Camera details updated successfully.");
      } else {
        const payload = {
          name: form.name.trim(),
          source_type: form.source_type,
          location: form.location.trim() || null,
          description: form.description.trim() || null,
        };

        if (form.source_type === "webcam") {
          payload.device_index = Number(form.device_index);
        } else {
          payload.source_uri = form.source_uri.trim();
        }

        await createCameraSource(payload);
        setSuccess("Camera source added successfully.");
      }

      closeForm();
      await loadCameras();
    } catch (err) {
      setError(err.message || "Unable to save camera source.");
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(camera) {
    const action = camera.is_active ? "deactivate" : "activate";

    if (!window.confirm(`Are you sure you want to ${action} this camera?`)) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      await updateCameraStatus(camera.id, !camera.is_active);
      setSuccess(`Camera ${action}d successfully.`);
      await loadCameras();
    } catch (err) {
      setError(err.message || "Unable to update camera status.");
    }
  }

  const activeCount = cameras.filter((camera) => camera.is_active).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            CCTV & Camera Sources
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {readOnly
              ? "View active campus camera sources."
              : "Register and manage campus camera sources."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadCameras}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          {!readOnly && (
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              <Plus size={17} />
              Add Camera
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-3 text-blue-700">
              <Camera size={22} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total visible sources</p>
              <p className="text-2xl font-bold text-slate-900">
                {loading ? "—" : cameras.length}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-50 p-3 text-green-700">
              <CheckCircle2 size={22} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Active sources</p>
              <p className="text-2xl font-bold text-slate-900">
                {loading ? "—" : activeCount}
              </p>
            </div>
          </div>
        </div>
      </div>

      {showForm && !readOnly && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">
              {editingCamera ? "Edit Camera Details" : "Register Camera Source"}
            </h3>
            <button type="button" onClick={closeForm} className="text-slate-500 hover:text-slate-900">
              <X size={20} />
            </button>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Camera Name *
            </label>
            <input
              required
              minLength={2}
              maxLength={150}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Example: Main Gate Camera"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
            />
          </div>

          {!editingCamera && (
            <>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Source Type *
                </label>
                <select
                  value={form.source_type}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      source_type: e.target.value,
                      source_uri: "",
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="webcam">Laptop Webcam</option>
                  <option value="sample_video">Sample CCTV Video</option>
                  <option value="ip_camera">IP Camera</option>
                </select>
              </div>

              {form.source_type === "webcam" && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Webcam Device Index *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.device_index}
                    onChange={(e) =>
                      setForm({ ...form, device_index: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Usually 0 for the default laptop webcam.
                  </p>
                </div>
              )}

              {form.source_type === "sample_video" && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Relative Video Path *
                  </label>
                  <input
                    required
                    value={form.source_uri}
                    onChange={(e) =>
                      setForm({ ...form, source_uri: e.target.value })
                    }
                    placeholder="sample_videos/campus_gate.mp4"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Use a relative path. Absolute paths and parent-directory
                    references are not allowed.
                  </p>
                </div>
              )}

              {form.source_type === "ip_camera" && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Camera Stream URL *
                  </label>
                  <input
                    required
                    type="url"
                    value={form.source_uri}
                    onChange={(e) =>
                      setForm({ ...form, source_uri: e.target.value })
                    }
                    placeholder="rtsp://camera-host:554/stream"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <p className="mt-1 text-xs text-amber-700">
                    Do not include usernames, passwords or query parameters.
                  </p>
                </div>
              )}
            </>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Campus Location
            </label>
            <input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Example: Main Entrance"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
  <label className="mb-1 block text-sm font-medium text-slate-700">
    Crowd Detection Threshold *
  </label>

  <input
    type="number"
    required
    min={1}
    max={500}
    step={1}
    value={form.crowd_threshold}
    onChange={(e) =>
      setForm({
        ...form,
        crowd_threshold: e.target.value,
      })
    }
    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
  />

  <p className="mt-1 text-xs text-slate-500">
    Generate a crowd alert when detected people reach this number (1–500).
  </p>
</div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Optional camera details"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {saving ? "Saving..." : editingCamera ? "Save Changes" : "Add Camera"}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg border border-slate-300 px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading camera sources...
          </div>
        ) : cameras.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Camera size={34} className="mx-auto mb-3 text-slate-400" />
            <h3 className="font-semibold text-slate-800">
              No camera sources found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {readOnly
                ? "No active camera sources are currently available."
                : "Add a webcam, sample video or IP camera source to get started."}
            </p>
          </div>
        ) : (
          cameras.map((camera) => (
            <div
              key={camera.id}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="rounded-lg bg-slate-100 p-3 text-slate-700">
                    <SourceIcon type={camera.source_type} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-900">
                      {camera.name}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {sourceLabels[camera.source_type] || camera.source_type}
                      {camera.location ? ` • ${camera.location}` : ""}
                    </p>
                    {camera.description && (
                      <p className="mt-1 text-sm text-slate-500">
                        {camera.description}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        camera.is_active
                          ? "bg-green-50 text-green-700"
                          : "bg-slate-100 text-slate-600"
                      }`}>
                        {camera.is_active ? "Active" : "Inactive"}
                      </span>
                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                        {camera.status || "unknown"}
                      </span>
                    </div>
                  </div>
                </div>

                {!readOnly && (
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openEditForm(camera)}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatusChange(camera)}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Power size={15} />
                      {camera.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                )}
              </div>

              <CameraMonitorPanel camera={camera} />
            </div>
          ))
        )}
      </div>

      <p className="text-xs text-slate-500">
        Camera registration is available now. Live capture and AI video
        processing will be connected in the upcoming monitoring milestones.
      </p>
    </div>
  );
}
