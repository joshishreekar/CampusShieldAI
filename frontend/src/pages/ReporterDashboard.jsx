
import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  AlertTriangle,
  FilePlus,
  ClipboardList,
  Clock,
  CheckCircle2,
  MapPin,
  History,
  RefreshCw,
  X,
  ShieldCheck,
  Paperclip,
  Bell,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import DashboardLayout from "../components/DashboardLayout";
import ComplaintLocationPicker from "../components/ComplaintLocationPicker";
import DepartmentNotificationsSection from "./DepartmentNotificationsSection";

import {
  getIncidents,
  createIncident,
  createEmergencySOS,
  getIncidentHistory,

} from "../services/incidentService";
import { uploadIncidentEvidence } from "../services/evidenceService";
const statusStyles = {
  submitted: "bg-blue-100 text-blue-800",
  assigned: "bg-purple-100 text-purple-800",
  acknowledged: "bg-indigo-100 text-indigo-800",
  in_progress: "bg-amber-100 text-amber-800",
  resolved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

const menuItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "sos", label: "Emergency SOS", icon: AlertTriangle },
  { id: "complaint", label: "Report Safety Complaint", icon: FilePlus },
  { id: "reports", label: "My Incident Reports & History", icon: ClipboardList },
  { id: "notifications", label: "Notifications", icon: Bell },
];

function formatStatus(status) {
  return (status || "").replaceAll("_", " ");
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

export default function ReporterDashboard() {
  const { user, logout } = useAuth();

  const [activeSection, setActiveSection] = useState("dashboard");

  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [sosProgress, setSosProgress] = useState(0);
  const [holdingSOS, setHoldingSOS] = useState(false);

  const sosTimerRef = useRef(null);
  const sosIntervalRef = useRef(null);
  const sosLockRef = useRef(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const [location, setLocation] = useState("");
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
    const [selectedAttachments, setSelectedAttachments] = useState([]);
    const [pendingEvidenceIncidentId, setPendingEvidenceIncidentId] = useState(null);
  const [selectedHistory, setSelectedHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const isSOS = activeSection === "sos";
  const isStudent = user?.role === "student";

  async function loadIncidents() {
    try {
      setError("");
      const data = await getIncidents();
      setIncidents(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadIncidents();
  }, []);

  function navigateTo(section) {
    setActiveSection(section);
    setError("");
    setSuccess("");
    setHistoryError("");
    setSelectedHistory(null);
  }

    function handleAttachmentSelection(event) {
    const files = Array.from(event.target.files || []);

    setError("");

    const allowedTypes = {
      "image/jpeg": 5 * 1024 * 1024,
      "image/png": 5 * 1024 * 1024,
      "image/webp": 5 * 1024 * 1024,
      "video/mp4": 25 * 1024 * 1024,
      "video/webm": 25 * 1024 * 1024,
    };

    if (selectedAttachments.length + files.length > 5) {
      setError("You can attach a maximum of 5 files.");
      event.target.value = "";
      return;
    }

    const newAttachments = [];

    for (const file of files) {
      if (!allowedTypes[file.type]) {
        setError(`${file.name}: Unsupported file type.`);
        break;
      }

      if (file.size > allowedTypes[file.type]) {
        setError(
          `${file.name}: File exceeds the allowed size limit.`
        );
        break;
      }

      newAttachments.push({
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (newAttachments.length === files.length) {
      setSelectedAttachments((previous) => [
        ...previous,
        ...newAttachments,
      ]);
    } else {
      newAttachments.forEach((item) =>
        URL.revokeObjectURL(item.previewUrl)
      );
    }

    event.target.value = "";
  }

  function removeAttachment(index) {
    setSelectedAttachments((previous) => {
      const item = previous[index];

      if (item) {
        URL.revokeObjectURL(item.previewUrl);
      }

      return previous.filter((_, i) => i !== index);
    });
  }





  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (title.trim().length < 3) {
      setError("Please enter a title with at least 3 characters.");
      return;
    }

    if (description.trim().length < 10) {
      setError("Description must contain at least 10 characters.");
      return;
    }

    if (location.trim().length < 2) {
  setError("Please enter a valid campus location.");
  return;
}

  const incidentData = {
    title: title.trim(),
    description: description.trim(),
    incident_type: "complaint",
    location: location.trim(),
    latitude,
    longitude,
  };

    
    let incidentCreated = Boolean(pendingEvidenceIncidentId);

    try {
      setSubmitting(true);

      let incidentId = pendingEvidenceIncidentId;

      // Create the complaint only once.
      if (!incidentId) {
        const createdIncident = await createIncident(incidentData);
        incidentId = createdIncident.id;
        setPendingEvidenceIncidentId(incidentId);
        incidentCreated = true;
      }

      // Upload remaining attachments.
      for (const attachment of [...selectedAttachments]) {
        await uploadIncidentEvidence(
          incidentId,
          attachment.file
        );

        URL.revokeObjectURL(attachment.previewUrl);

        setSelectedAttachments((previous) =>
          previous.filter((item) => item !== attachment)
        );
      }

      setSuccess(
        `Safety complaint submitted successfully. All evidence uploads completed.`
      );

      setTitle("");
      setDescription("");

      setLocation("");
      setLatitude(null);
      setLongitude(null);
      setSelectedAttachments([]);
      setPendingEvidenceIncidentId(null);

      await loadIncidents();

    } catch (err) {
      setError(
        incidentCreated
          ? `Complaint created successfully, but an attachment upload failed: ${err.message}. Click Submit again to retry remaining attachments without creating another complaint.`
          : err.message
      );
    } finally {
      setSubmitting(false);
    }

  }

function getEmergencyCoordinates() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      console.error("GPS Error: Geolocation is not supported.");
      resolve({});
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        console.log("GPS SUCCESS:", {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });

        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        console.error("GPS ERROR:", {
          code: error.code,
          message: error.message,
        });

        resolve({});
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  });
}

function stopSOSHold() {
  // If the 3-second timer already fired, do not cancel the submission.
  if (sosTimerRef.current === null) return;

  clearTimeout(sosTimerRef.current);
  clearInterval(sosIntervalRef.current);

  sosTimerRef.current = null;
  sosIntervalRef.current = null;

  setHoldingSOS(false);
  setSosProgress(0);
}

function startSOSHold() {
  if (sosLockRef.current || submitting || sosTimerRef.current) {
    return;
  }

  setError("");
  setSuccess("");
  setSosProgress(0);
  setHoldingSOS(true);

  let progress = 0;

  // Update the visual progress every 30 milliseconds.
  sosIntervalRef.current = setInterval(() => {
    progress = Math.min(progress + 1, 100);
    setSosProgress(progress);
  }, 30);

  // Send the emergency after 3 seconds.
  sosTimerRef.current = setTimeout(async () => {
    clearInterval(sosIntervalRef.current);
    sosIntervalRef.current = null;
    sosTimerRef.current = null;

    setSosProgress(100);
    setHoldingSOS(false);

    // Lock immediately to prevent duplicate submissions.
    sosLockRef.current = true;
    setSubmitting(true);

    try {
      const locationData = await getEmergencyCoordinates();
      const incident = await createEmergencySOS(locationData);

      setSuccess(
        `Emergency SOS sent successfully! Incident #${incident.id} has been routed to Security Department.`
      );

      await loadIncidents();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
      sosLockRef.current = false;
      setSosProgress(0);
    }
  }, 3000);
}

function handleSOSKeyDown(event) {
  if (event.repeat) return;

  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    startSOSHold();
  }
}

function handleSOSKeyUp(event) {
  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    stopSOSHold();
  }
}


  async function openHistory(incidentId) {
    setSelectedHistory(null);
    setHistoryError("");
    setHistoryLoading(true);

    try {
      const data = await getIncidentHistory(incidentId);

      setSelectedHistory({
        incidentId,
        entries: data,
      });
    } catch (err) {
      setHistoryError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  }

  const activeCount = incidents.filter(
    (item) => !["resolved", "rejected"].includes(item.status)
  ).length;

  const resolvedCount = incidents.filter(
    (item) => item.status === "resolved"
  ).length;

    const pageTitle =
    activeSection === "dashboard"
      ? "Dashboard"
      : activeSection === "sos"
        ? "Emergency SOS"
        : activeSection === "complaint"
          ? "Report Safety Complaint"
          : activeSection === "reports"
            ? "My Incident Reports & History"
            : "Notifications";

  const pageDescription =
    activeSection === "dashboard"
      ? "Your campus safety overview."
      : activeSection === "sos"
        ? "Request immediate campus emergency assistance."
        : activeSection === "complaint"
          ? "Report a campus safety issue."
          : activeSection === "reports"
            ? "Track your submitted complaints and emergency reports."
            : "Stay updated about your reported incidents and their progress.";

  return (
    <DashboardLayout
      user={user}
      logout={logout}
      title={pageTitle}
      description={pageDescription}
      menuItems={menuItems}
      activeSection={activeSection}
      onNavigate={navigateTo}
    >
      {/* Dashboard overview */}
      {activeSection === "dashboard" && (
        <div className="space-y-7">
          <section className="rounded-2xl bg-blue-950 p-7 text-white shadow-lg">
            <p className="mb-2 text-sm font-medium text-blue-300">
              PROUDHADEVARAYA INSTITUTE OF TECHNOLOGY
            </p>

            <h2 className="text-3xl font-bold">
              {isStudent ? "Student Dashboard" : "Lecturer Dashboard"}
            </h2>

            <p className="mt-2 text-sm text-blue-100">
              Your campus safety and emergency assistance centre.
            </p>

            <p className="mt-5 text-sm text-blue-200">
              Welcome, {user?.full_name}
            </p>
          </section>

          <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-2xl border bg-white p-5 shadow-sm">
              <ClipboardList className="mb-3 text-blue-900" size={25} />
              <p className="text-sm text-slate-500">Total Reports</p>
              <p className="mt-1 text-3xl font-bold">{incidents.length}</p>
            </div>

            <div className="rounded-2xl border bg-white p-5 shadow-sm">
              <Clock className="mb-3 text-amber-600" size={25} />
              <p className="text-sm text-slate-500">Active Reports</p>
              <p className="mt-1 text-3xl font-bold">{activeCount}</p>
            </div>

            <div className="rounded-2xl border bg-white p-5 shadow-sm">
              <CheckCircle2 className="mb-3 text-green-600" size={25} />
              <p className="text-sm text-slate-500">Resolved Reports</p>
              <p className="mt-1 text-3xl font-bold">{resolvedCount}</p>
            </div>
          </section>

          {error && (
            <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          <section className="grid gap-5 md:grid-cols-2">
            <button
              onClick={() => navigateTo("sos")}
              className="rounded-2xl border border-red-200 bg-white p-6 text-left shadow-sm transition hover:border-red-400 hover:shadow-md"
            >
              <AlertTriangle className="mb-3 text-red-600" size={30} />
              <h3 className="text-lg font-bold text-slate-900">
                Emergency SOS
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Request emergency assistance from campus authorities.
              </p>
              <span className="mt-4 inline-block text-sm font-semibold text-red-700">
                Open SOS →
              </span>
            </button>

            <button
              onClick={() => navigateTo("complaint")}
              className="rounded-2xl border border-blue-200 bg-white p-6 text-left shadow-sm transition hover:border-blue-400 hover:shadow-md"
            >
              <FilePlus className="mb-3 text-blue-900" size={30} />
              <h3 className="text-lg font-bold text-slate-900">
                Report Safety Complaint
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Report maintenance, safety or other campus issues.
              </p>
              <span className="mt-4 inline-block text-sm font-semibold text-blue-900">
                Create Complaint →
              </span>
            </button>
          </section>
        </div>
      )}

      
{/* Dedicated Emergency SOS screen */}
{activeSection === "sos" && (
  <section className="mx-auto max-w-2xl rounded-2xl border border-red-200 bg-white p-6 shadow-sm sm:p-8">
    <div className="mb-6 text-center">
      <AlertTriangle className="mx-auto mb-3 text-red-700" size={42} />

      <h3 className="text-2xl font-bold text-slate-900">
        Emergency SOS
      </h3>

      <p className="mt-2 text-sm text-slate-600">
        Request immediate assistance from the Campus Security Department.
      </p>
    </div>

    {error && (
      <div className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    )}

    {success && (
      <div className="mb-5 rounded-xl bg-green-50 p-4 text-sm text-green-700">
        <CheckCircle2 className="mb-2 inline-block" size={18} />
        <p>{success}</p>
      </div>
    )}

    <div className="mb-7 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      <p className="font-bold">Before activating SOS</p>
      <p className="mt-1">
        Press and hold the emergency button for 3 seconds.
        Releasing it early will cancel the alert.
      </p>
      <p className="mt-2">
        The alert will automatically receive critical priority
        and be sent to the Security Department.
      </p>
    </div>

    <div className="flex flex-col items-center">
      <button
        type="button"
        disabled={submitting}
        onPointerDown={startSOSHold}
        onPointerUp={stopSOSHold}
        onPointerLeave={stopSOSHold}
        onPointerCancel={stopSOSHold}
        onKeyDown={handleSOSKeyDown}
        onKeyUp={handleSOSKeyUp}
        onBlur={stopSOSHold}
        onContextMenu={(event) => event.preventDefault()}
        className="flex h-44 w-44 select-none touch-none flex-col items-center justify-center rounded-full border-8 border-red-200 bg-red-700 text-white shadow-xl transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
        aria-label="Press and hold for three seconds to send emergency SOS"
      >
        <AlertTriangle size={42} />

        <span className="mt-2 text-xl font-extrabold">
          {submitting ? "SENDING" : holdingSOS ? "HOLD..." : "SOS"}
        </span>

        <span className="mt-1 text-xs font-semibold">
          {holdingSOS ? "Keep holding" : "Hold for 3 seconds"}
        </span>
      </button>

      <div className="mt-6 h-3 w-full overflow-hidden rounded-full bg-red-100">
        <div
          className="h-full rounded-full bg-red-600 transition-all duration-75"
          style={{ width: `${sosProgress}%` }}
        />
      </div>

      <p className="mt-3 text-sm font-medium text-slate-600">
        {submitting
          ? "Sending emergency alert..."
          : holdingSOS
            ? `${Math.floor(sosProgress * 3 / 100 * 10) / 10} seconds`
            : "Press and hold the button to activate SOS"}
      </p>

      {holdingSOS && (
        <button
          type="button"
          onClick={stopSOSHold}
          className="mt-4 rounded-lg border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
      )}
    </div>

    <p className="mt-7 text-center text-xs text-slate-500">
      For immediate danger, also contact campus security or
      emergency services directly.
    </p>
  </section>
)}

{/* Safety Complaint form - existing functionality preserved */}
{activeSection === "complaint" && (
  <section className="mx-auto max-w-3xl rounded-2xl border bg-white p-6 shadow-sm sm:p-8">
    <div className="mb-6 flex items-center gap-3">
      <FilePlus className="text-blue-950" size={27} />

      <div>
        <h3 className="text-xl font-bold text-slate-900">
          Safety Complaint Form
        </h3>
        <p className="text-sm text-slate-500">
          Provide details about the safety issue.
        </p>
      </div>
    </div>

    {error && (
      <div className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    )}

    {success && (
      <div className="mb-5 rounded-xl bg-green-50 p-4 text-sm text-green-700">
        {success}
      </div>
    )}

    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Incident Title
        </label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          minLength={3}
          maxLength={200}
          placeholder="Enter a short incident title"
          className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-700"
        />
      </div>



      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Description
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          minLength={10}
          rows={4}
          placeholder="Explain what happened and any important details..."
          className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-700"
        />
      </div>





      <div className="space-y-3">
  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
    <MapPin size={17} />
    Campus Location
  </label>

  <ComplaintLocationPicker
    latitude={latitude}
    longitude={longitude}
    location={location}
    setLocation={setLocation}
    setLatitude={setLatitude}
    setLongitude={setLongitude}
  />

  <input
    value={location}
    onChange={(e) => setLocation(e.target.value)}
    required
    minLength={2}
    maxLength={255}
    placeholder="Selected location or enter campus location manually"
    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-700"
  />
</div>

      {/* Evidence attachments */}
      <div className="space-y-3 rounded-xl border border-dashed border-slate-300 p-4">
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Paperclip size={18} />
          Attach Photos or Videos (Optional)
        </label>

        <p className="text-xs text-slate-500">
          Maximum 5 files. Images up to 5 MB each and videos up to 25 MB each.
          Supported: JPG, JPEG, PNG, WEBP, MP4 and WEBM.
        </p>

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
          multiple
          disabled={submitting}
          onChange={handleAttachmentSelection}
          className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-semibold file:text-blue-900 hover:file:bg-blue-100"
        />

        {selectedAttachments.length > 0 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {selectedAttachments.map((item, index) => (
              <div
                key={`${item.file.name}-${index}`}
                className="overflow-hidden rounded-xl border border-slate-200"
              >
                {item.file.type.startsWith("image/") ? (
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="h-40 w-full object-cover"
                  />
                ) : (
                  <video
                    src={item.previewUrl}
                    controls
                    className="h-40 w-full bg-black object-contain"
                  />
                )}

                <div className="flex items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {item.file.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {(item.file.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeAttachment(index)}
                    disabled={submitting}
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                    aria-label={`Remove ${item.file.name}`}
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-950 px-5 py-3 font-semibold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <FilePlus size={19} />
        {submitting ? "Submitting..." : "Submit Safety Complaint"}
      </button>
    </form>
  </section>
)}


      {/* My reports and history */}
      {activeSection === "reports" && (
        <section className="rounded-2xl border bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                My Incident Reports
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Track your submitted complaints and emergency reports.
              </p>
            </div>

            <button
              onClick={loadIncidents}
              className="flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold hover:bg-slate-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {error && (
            <div className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <p className="py-8 text-center text-slate-500">
              Loading your reports...
            </p>
          ) : incidents.length === 0 ? (
            <div className="rounded-xl bg-slate-50 py-10 text-center">
              <ClipboardList
                className="mx-auto mb-3 text-slate-400"
                size={35}
              />
              <p className="font-semibold text-slate-700">
                No incidents reported yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Your submitted reports will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {incidents.map((incident) => (
                <article
                  key={incident.id}
                  className="rounded-xl border border-slate-200 p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase text-slate-400">
                        Incident #{incident.id}
                      </p>
                      <h4 className="mt-1 text-lg font-bold text-slate-900">
                        {incident.title}
                      </h4>
                      <p className="mt-1 text-sm text-slate-500">
                        {incident.category} · {incident.incident_type.toUpperCase()}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                          statusStyles[incident.status] ||
                          "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {formatStatus(incident.status)}
                      </span>

                      <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold capitalize text-red-700">
                        {incident.priority}
                      </span>
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-6 text-slate-700">
                    {incident.description}
                  </p>
                  
                  {incident.status === "resolved" && incident.resolution_details && (
  <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4">
    <p className="font-semibold text-green-800">
      Resolution Details
    </p>

    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-green-900">
      {incident.resolution_details}
    </p>

    {incident.resolved_at && (
      <p className="mt-2 text-xs text-green-700">
        Resolved: {formatDate(incident.resolved_at)}
      </p>
    )}
  </div>
)}

                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <MapPin size={14} />
                      {incident.location}
                    </span>
                    <span>Reported: {formatDate(incident.created_at)}</span>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <button
                      onClick={() => openHistory(incident.id)}
                      className="flex items-center gap-2 text-sm font-semibold text-blue-900 hover:text-blue-700"
                    >
                      <History size={17} />
                      View Incident History
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {historyLoading && (
            <div className="mt-5 rounded-xl bg-blue-50 p-4 text-sm text-blue-800">
              Loading incident history...
            </div>
          )}

          {historyError && (
            <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {historyError}
            </div>
          )}

          
{selectedHistory && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
    <section className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8">

      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-slate-900">
            Incident History
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Incident #{selectedHistory.incidentId}
          </p>
        </div>

        <button
          onClick={() => setSelectedHistory(null)}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          aria-label="Close history"
        >
          <X size={22} />
        </button>
      </div>

      <div className="space-y-5">
        {selectedHistory.entries.map((entry) => (
          <div
            key={entry.id}
            className="border-l-2 border-blue-400 pb-3 pl-4"
          >
            <p className="font-semibold capitalize text-slate-800">
              {formatStatus(entry.new_status || entry.action)}
            </p>

            <p className="mt-1 text-sm text-slate-600">
              {entry.description}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              {formatDate(entry.created_at)}
            </p>
          </div>
        ))}
      </div>

      <button
        onClick={() => setSelectedHistory(null)}
        className="mt-7 w-full rounded-xl bg-blue-950 px-5 py-3 font-semibold text-white hover:bg-blue-900"
      >
        Close History
      </button>

    </section>
  </div>
)}

        </section>
      )}
            {/* Student and Lecturer Notifications */}
      {activeSection === "notifications" && (
        <DepartmentNotificationsSection
          title="My Notifications"
          description="Stay updated about your reported incidents and their progress."
          loadingMessage="Loading your notifications..."
          emptyMessage="Notifications about your incidents will appear here."
        />
      )}
    </DashboardLayout>
  );
}
