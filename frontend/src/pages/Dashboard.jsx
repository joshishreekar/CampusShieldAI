
import { useEffect, useRef, useState } from "react";
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  Building2,
  Camera,
  AlertTriangle,
  ClipboardList,
  Settings,
  UserRound,
  Bell,
  Clock3,
  CheckCircle2,
  History,
  UserCog,
  BarChart3,
  ClipboardCheck,
  MapPin,
} from "lucide-react";

import ReporterDashboard from "./ReporterDashboard";
import AdminDepartmentSection from "./AdminDepartmentSection";
import AdminUserSection from "./AdminUserSection";
import DashboardLayout from "../components/DashboardLayout";
import IncidentEvidenceGallery from "../components/IncidentEvidenceGallery";
import AdminAnalyticsSection from "./AdminAnalyticsSection";
import CameraManagementSection from "./CameraManagementSection";
import AIAlertsSection from "./AIAlertsSection";
import DepartmentNotificationsSection from "./DepartmentNotificationsSection";
import { useAuth } from "../context/AuthContext";
import { useWebSocket } from "../context/WebSocketContext";
import {
  getIncidents,
  updateIncidentStatus,
  getIncidentHistory,
  assignIncident,
} from "../services/incidentService";

import {
  getDepartments,
  getDepartmentAccounts,
} from "../services/departmentService";

import {
  getAdminSummary,
  getDepartmentSummary,
} from "../services/analyticsService";


const dashboardConfig = {
  admin: {
    title: "Admin Dashboard",
    description: "Manage campus safety, users, departments and incidents.",
    cards: [
      {
        title: "Departments",
        value: "8",
        description: "Campus departments",
        icon: Building2,
      },
      {
        title: "Total Users",
        value: "—",
        description: "Registered campus users",
        icon: Users,
      },
      {
        title: "Total Incidents",
        value: "—",
        description: "Campus incident reports",
        icon: AlertTriangle,
      },
      {
        title: "System Monitoring",
        value: "Planned",
        description: "CCTV and AI monitoring",
        icon: Camera,
      },
    ],
  },

  
  department: {
    title: "Department Dashboard",
    description: "Manage incidents assigned to your department.",
    cards: [
      {
        title: "Assigned Incidents",
        value: "—",
        description: "Total incidents assigned to your department",
        icon: ClipboardList,
      },
      {
        title: "Pending Incidents",
        value: "—",
        description: "Incidents awaiting action",
        icon: AlertTriangle,
      },
      {
        title: "In Progress",
        value: "—",
        description: "Incidents currently being handled",
        icon: Clock3,
      },
      {
        title: "Resolved Incidents",
        value: "—",
        description: "Successfully resolved incidents",
        icon: CheckCircle2,
      },
    ],
  },

};


const adminMenuItems = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    id: "departments",
    label: "Manage Departments",
    icon: Building2,
  },
  {
    id: "users",
    label: "Manage Users",
    icon: Users,
  },
  {
    id: "incidents",
    label: "All Incidents",
    icon: AlertTriangle,
  },
  {
    id: "assignments",
    label: "Assign Incidents",
    icon: ClipboardCheck,
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: BarChart3,
  },
  {
    id: "monitoring",
    label: "CCTV Monitoring",
    icon: Camera,
  },
  {
  id: "ai-alerts",
  label: "AI Alert Verification",
  icon: ClipboardCheck,
  },
  {
    id: "notifications",
    label: "Notifications",
    icon: Bell,
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
  },
];


const departmentMenuItems = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    id: "incidents",
    label: "Assigned Incidents",
    icon: ClipboardList,
  },
  {
    id: "history",
    label: "Incident History",
    icon: History,
  },
  {
    id: "notifications",
    label: "Notifications",
    icon: Bell,
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
  },
];


const sectionDetails = {
  admin: {
    analytics: {
      title: "Analytics",
      description: "Campus incident analytics and department performance.",
      icon: BarChart3,
    },
    monitoring: {
      title: "CCTV Monitoring",
      description: "Live CCTV, webcam and AI-based safety monitoring.",
      icon: Camera,
    },
    notifications: {
      title: "Notifications",
      description: "Campus safety notifications.",
      icon: Bell,
    },
    settings: {
      title: "Settings",
      description: "Manage CampusShield system settings.",
      icon: Settings,
    },
  },

department: {
  monitoring: {
    title: "CCTV Monitoring",
    description: "View configured campus CCTV and webcam sources.",
    icon: Camera,
  },
  notifications: {
    title: "Notifications",
    description: "Department incident notifications.",
    icon: Bell,
  },
  settings: {
    title: "Settings",
    description: "Department account settings.",
    icon: Settings,
  },
},
};


function ModulePlaceholder({ details }) {
  const Icon = details.icon;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="mb-4 inline-flex rounded-xl bg-blue-50 p-4 text-blue-900">
        <Icon size={30} />
      </div>

      <h2 className="text-xl font-bold text-slate-900">
        {details.title}
      </h2>

      <p className="mt-2 text-sm text-slate-500">
        {details.description}
      </p>

      <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
        This module is planned for a later development phase.
      </p>
    </div>
  );
}


function Overview({
  config,
  user,
  stats,
  statsLoading,
  statsError,
}) {
  return (
    <div className="space-y-6">

      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Welcome, {user?.full_name || user?.username || "User"}
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Here is your CampusShield overview.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {config.cards.map((card) => {
          const Icon = card.icon;

          let value = card.value;
          let description = card.description;

          if (config.title === "Admin Dashboard") {

            if (card.title === "Departments") {
              value = statsLoading
                ? "..."
                : stats
                  ? `${stats.active_departments}/${stats.total_departments}`
                  : "—";

              description = "Active / total departments";
            }

            if (card.title === "Total Users") {
              value = statsLoading
                ? "..."
                : stats?.total_users ?? "—";

              description = stats
                ? `${stats.active_users} active · ${stats.inactive_users} inactive`
                : "Registered campus users";
            }

            if (card.title === "Total Incidents") {
              value = statsLoading
                ? "..."
                : stats?.total_incidents ?? "—";

              description = stats
                ? `${stats.pending_incidents} pending · ${stats.resolved_incidents} resolved`
                : "Campus incident reports";
            }
          }
          
          if (config.title === "Department Dashboard") {
            if (card.title === "Assigned Incidents") {
              value = statsLoading
                ? "..."
                : stats?.total_assigned ?? "—";
            }

            if (card.title === "Pending Incidents") {
              value = statsLoading
                ? "..."
                : stats?.pending_incidents ?? "—";
            }

            if (card.title === "In Progress") {
              value = statsLoading
                ? "..."
                : stats?.in_progress_incidents ?? "—";
            }

            if (card.title === "Resolved Incidents") {
              value = statsLoading
                ? "..."
                : stats?.resolved_incidents ?? "—";
            }
          }


          return (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="mb-4 inline-flex rounded-xl bg-blue-50 p-3 text-blue-900">
                <Icon size={23} />
              </div>

              <p className="text-sm font-medium text-slate-500">
                {card.title}
              </p>

              <h4 className="mt-1 text-2xl font-bold text-slate-950">
                {value}
              </h4>

              <p className="mt-2 text-xs text-slate-500">
                {description}
              </p>
            </div>
          );
        })}
      </div>

      {statsError && (
  <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
    Unable to load dashboard statistics: {statsError}
  </p>
)}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-bold text-slate-900">
          CampusShield Safety Management
        </h3>

        <p className="mt-2 text-sm leading-6 text-slate-600">
          CampusShield helps manage campus emergencies, safety complaints,
          incident assignments and department-level response activities.
        </p>
      </div>

    </div>
  );
}


function AdminIncidentSection() {
  const { lastMessage } = useWebSocket();
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedHistory, setSelectedHistory] = useState(null);
  const [resolutionIncidentId, setResolutionIncidentId] = useState(null);
  const [resolutionDetails, setResolutionDetails] = useState("");
  const [resolutionError, setResolutionError] = useState("");
  const [resolutionSaving, setResolutionSaving] = useState(false);
  async function loadIncidents() {
    try {
      setLoading(true);
      setError("");

      const data = await getIncidents();
      setIncidents(Array.isArray(data) ? data : data.items || []);
    } catch (err) {
      setError(err.message || "Unable to load incidents.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
  loadIncidents();
}, []);

useEffect(() => {
  if (lastMessage?.type === "notification") {
    loadIncidents();
  }
}, [lastMessage]);

  async function handleStatusChange(incidentId, status) {
  if (status === "resolved") {
    setResolutionIncidentId(incidentId);
    setResolutionDetails("");
    setResolutionError("");
    return;
  }

  try {
    await updateIncidentStatus(incidentId, {
      status,
      description: `Status updated to ${status}`,
    });

    await loadIncidents();
  } catch (err) {
    alert(err.message || "Unable to update incident status.");
  }
}

async function handleResolutionSubmit(e) {
  e.preventDefault();

  const details = resolutionDetails.trim();

  if (details.length < 10) {
    setResolutionError(
      "Please enter at least 10 characters describing the resolution."
    );
    return;
  }

  try {
    setResolutionSaving(true);
    setResolutionError("");

    await updateIncidentStatus(resolutionIncidentId, {
      status: "resolved",
      resolution_details: details,
      description: details,
    });

    setResolutionIncidentId(null);
    setResolutionDetails("");

    await loadIncidents();
  } catch (err) {
    setResolutionError(
      err.message || "Unable to resolve this incident."
    );
  } finally {
    setResolutionSaving(false);
  }
}

  async function openHistory(incidentId) {
    try {
      const data = await getIncidentHistory(incidentId);
      setSelectedHistory(data);
    } catch (err) {
      alert(err.message || "Unable to load incident history.");
    }
  }

  if (loading) {
    return <p className="text-slate-500">Loading incidents...</p>;
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          All Incidents
        </h2>

        <p className="text-sm text-slate-500">
          View and manage campus incident reports.
        </p>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="p-4">Incident</th>
              <th className="p-4">Type</th>
              <th className="p-4">Priority</th>
              <th className="p-4">Status</th>
              <th className="p-4">Location</th>
              <th className="p-4">Resolution</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {incidents.map((incident) => (
              <tr key={incident.id}>
                <td className="p-4">
                  <p className="font-semibold text-slate-900">
                    {incident.title}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    #{incident.id}
                  </p>
                  <IncidentEvidenceGallery incidentId={incident.id} />
                </td>

                <td className="p-4 capitalize">
                  {incident.incident_type}
                </td>

                <td className="p-4 capitalize">
                  {incident.priority}
                </td>

                <td className="p-4">
                  <select
                    value={incident.status}
                    onChange={(e) =>
                      handleStatusChange(incident.id, e.target.value)
                    }
                    className="rounded-lg border border-slate-200 p-2"
                  >
                    {[
                      "submitted",
                      "acknowledged",
                      "assigned",
                      "in_progress",
                      "resolved",
                      "rejected",
                    ].map((status) => (
                      <option key={status} value={status}>
                        {status.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </td>

                <td className="p-4">
                  {incident.location}
                </td>

                <td className="p-4">
  {incident.resolution_details ? (
    <div className="min-w-48 rounded-lg bg-green-50 p-3">
      <p className="font-semibold text-green-800">
        Resolution Details
      </p>
      <p className="mt-1 whitespace-pre-wrap text-sm text-green-900">
        {incident.resolution_details}
      </p>
    </div>
  ) : (
    <span className="text-slate-400">Not resolved</span>
  )}
</td>

                <td className="p-4">
                  <button
                    onClick={() => openHistory(incident.id)}
                    className="font-medium text-blue-700 hover:underline"
                  >
                    History
                  </button>
                </td>
              </tr>
            ))}

            {incidents.length === 0 && (
              <tr>
                <td
                  colSpan="6"
                  className="p-8 text-center text-slate-500"
                >
                  No incidents found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      
      {resolutionIncidentId !== null && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <form
      onSubmit={handleResolutionSubmit}
      className="w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-xl"
    >
      <div>
        <h3 className="text-lg font-bold text-slate-900">
          Resolve Incident #{resolutionIncidentId}
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          Explain what action was taken to resolve this incident.
        </p>
      </div>

      <textarea
        value={resolutionDetails}
        onChange={(e) => setResolutionDetails(e.target.value)}
        rows={5}
        maxLength={5000}
        minLength={10}
        required
        placeholder="Describe the resolution..."
        className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-blue-500 focus:outline-none"
      />

      <p className="text-xs text-slate-500">
        Minimum 10 characters. Maximum 5000 characters.
      </p>

      {resolutionError && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {resolutionError}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={() => {
            setResolutionIncidentId(null);
            setResolutionDetails("");
            setResolutionError("");
          }}
          disabled={resolutionSaving}
          className="rounded-xl border border-slate-300 px-4 py-2 text-slate-700"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={resolutionSaving || resolutionDetails.trim().length < 10}
          className="rounded-xl bg-green-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
        >
          {resolutionSaving ? "Saving..." : "Confirm Resolution"}
        </button>
      </div>
    </form>
  </div>
)}

      {selectedHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Incident History
              </h3>

              <button
                onClick={() => setSelectedHistory(null)}
                className="rounded-lg px-3 py-1 text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            {(Array.isArray(selectedHistory)
              ? selectedHistory
              : selectedHistory.items || []
            ).map((item) => (
              <div
                key={item.id}
                className="mb-3 rounded-xl border border-slate-200 p-4"
              >
                <p className="font-semibold text-slate-900">
                  {item.action || "Incident updated"}
                </p>

                <p className="mt-1 text-sm text-slate-600">
                  {item.description}
                </p>

                <p className="mt-2 text-xs text-slate-400">
                  {item.created_at || item.timestamp || ""}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


function AdminAssignmentSection() {
  const { lastMessage } = useWebSocket();
  const [incidents, setIncidents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [staff, setStaff] = useState([]);
  const [selectedDepartments, setSelectedDepartments] = useState({});
  const [selectedStaff, setSelectedStaff] = useState({});
  const [editingAssignments, setEditingAssignments] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [incidentData, departmentData] = await Promise.all([
        getIncidents(),
        getDepartments(),
      ]);

      setIncidents(
        Array.isArray(incidentData)
          ? incidentData
          : incidentData.items || []
      );

      setDepartments(
        Array.isArray(departmentData)
          ? departmentData
          : departmentData.items || []
      );
    } catch (err) {
      setError(err.message || "Unable to load assignment data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);
  useEffect(() => {
  if (lastMessage?.type === "notification") {
    loadData();
  }
}, [lastMessage]);
  async function handleDepartmentChange(incidentId, departmentId) {
    setSelectedDepartments((prev) => ({
      ...prev,
      [incidentId]: departmentId,
    }));

    setSelectedStaff((prev) => ({
      ...prev,
      [incidentId]: "",
    }));

    if (!departmentId) {
      setStaff((prev) => ({
        ...prev,
        [incidentId]: [],
      }));
      return;
    }

    try {
      const data = await getDepartmentAccounts(departmentId);

      setStaff((prev) => ({
        ...prev,
        [incidentId]: Array.isArray(data) ? data : data.items || [],
      }));
    } catch (err) {
      setError(err.message || "Unable to load department staff.");
    }
  }

  async function handleEditAssignment(incident) {
  setEditingAssignments((prev) => ({
    ...prev,
    [incident.id]: true,
  }));

  setSelectedDepartments((prev) => ({
    ...prev,
    [incident.id]: String(incident.department_id),
  }));

  setSelectedStaff((prev) => ({
    ...prev,
    [incident.id]: incident.assigned_to_id
      ? String(incident.assigned_to_id)
      : "",
  }));

  try {
    const data = await getDepartmentAccounts(incident.department_id);

    setStaff((prev) => ({
      ...prev,
      [incident.id]: Array.isArray(data) ? data : data.items || [],
    }));
  } catch (err) {
    setError(err.message || "Unable to load department staff.");
  }
}

  async function handleAssign(incidentId) {
    const departmentId = selectedDepartments[incidentId];
    const staffId = selectedStaff[incidentId];

    if (!departmentId) {
      setError("Please select a department.");
      return;
    }

    try {
      setError("");
      setSuccess("");

      await assignIncident(incidentId, {
        department_id: Number(departmentId),
        assigned_to_id: staffId ? Number(staffId) : null,
      });

setSuccess(`Incident #${incidentId} assignment saved successfully.`);

setEditingAssignments((prev) => ({
  ...prev,
  [incidentId]: false,
}));

await loadData();
    } catch (err) {
      setError(err.message || "Unable to assign incident.");
    }
  }

  if (loading) {
    return <p className="text-slate-500">Loading assignment data...</p>;
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Assign Incidents
        </h2>

        <p className="text-sm text-slate-500">
          Assign incidents to the appropriate department and staff member.
        </p>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">
          {success}
        </p>
      )}

      <div className="space-y-4">
        {incidents.map((incident) => (
          <div
            key={incident.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="mb-4">
              <h3 className="font-bold text-slate-900">
                #{incident.id} — {incident.title}
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                {incident.description}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Priority: {incident.priority} · Status: {incident.status}
              </p>

              <p className="mt-2 text-xs font-semibold">
  Department:{" "}
  {departments.find(
    (d) => Number(d.id) === Number(incident.department_id)
  )?.name || "Not assigned"}
</p>

<p className="mt-1 text-xs font-semibold">
  Assignment Source:{" "}
  {incident.assignment_source === "ai"
    ? "AI Assigned"
    : incident.assignment_source === "admin"
    ? "Admin Assigned"
    : incident.assignment_source === "system"
    ? "System Assigned (SOS)"
    : "Awaiting Admin Assignment"}
</p>

            </div>

            {!incident.department_id || editingAssignments[incident.id] ? (
  <div className="space-y-3">
    <div className="grid gap-3 md:grid-cols-2">
      <select
        value={selectedDepartments[incident.id] || ""}
        onChange={(e) =>
          handleDepartmentChange(incident.id, e.target.value)
        }
        className="rounded-xl border border-slate-200 p-3 text-sm"
      >
        <option value="">Select department</option>

        {departments.map((department) => (
          <option key={department.id} value={department.id}>
            {department.name}
          </option>
        ))}
      </select>

      <select
        value={selectedStaff[incident.id] || ""}
        onChange={(e) =>
          setSelectedStaff((prev) => ({
            ...prev,
            [incident.id]: e.target.value,
          }))
        }
        className="rounded-xl border border-slate-200 p-3 text-sm"
        disabled={!selectedDepartments[incident.id]}
      >
        <option value="">Select staff (optional)</option>

        {(staff[incident.id] || []).map((member) => (
          <option key={member.id} value={member.id}>
            {member.full_name} ({member.username})
          </option>
        ))}
      </select>
    </div>

    <div className="flex flex-wrap gap-3">
      <button
        type="button"
        onClick={() => handleAssign(incident.id)}
        disabled={!selectedDepartments[incident.id]}
        className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-blue-800 hover:shadow-lg transition-all disabled:cursor-not-allowed disabled:opacity-50"
      >
        {editingAssignments[incident.id]
          ? "Save Changes"
          : "Assign Incident"}
      </button>

      {editingAssignments[incident.id] && (
        <button
          type="button"
          onClick={() => {
            setEditingAssignments((prev) => ({
              ...prev,
              [incident.id]: false,
            }));

            setSelectedDepartments((prev) => ({
              ...prev,
              [incident.id]: "",
            }));

            setSelectedStaff((prev) => ({
              ...prev,
              [incident.id]: "",
            }));
          }}
          className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          Cancel
        </button>
      )}
    </div>
  </div>
) : (
  <button
    type="button"
    onClick={() => handleEditAssignment(incident)}
    className="rounded-xl border border-slate-300 bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-200"
  >
    Edit Assignment
  </button>
)}
          </div>
        ))}

        {incidents.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
            No incidents available for assignment.
          </div>
        )}
      </div>
    </div>
  );
}


function DepartmentIncidentSection({ section }) {
  const { lastMessage } = useWebSocket();
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedHistory, setSelectedHistory] = useState(null);
  const [resolutionIncidentId, setResolutionIncidentId] = useState(null);
  const [resolutionDetails, setResolutionDetails] = useState("");
  const [resolutionError, setResolutionError] = useState("");
  const [resolutionSaving, setResolutionSaving] = useState(false);

  async function loadIncidents() {
    try {
      setLoading(true);
      setError("");

      const data = await getIncidents();

      setIncidents(
        Array.isArray(data) ? data : data.items || []
      );
    } catch (err) {
      setError(err.message || "Unable to load department incidents.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadIncidents();
  }, []);
  useEffect(() => {
  if (lastMessage?.type === "notification") {
    loadIncidents();
  }
}, [lastMessage]);
  async function handleStatusChange(incidentId, status) {
  if (status === "resolved") {
    setResolutionIncidentId(incidentId);
    setResolutionDetails("");
    setResolutionError("");
    return;
  }

  try {
    await updateIncidentStatus(incidentId, {
      status,
      description: `Department updated status to ${status}`,
    });

    await loadIncidents();
  } catch (err) {
    alert(err.message || "Unable to update incident.");
  }
}

async function handleResolutionSubmit(e) {
  e.preventDefault();

  const details = resolutionDetails.trim();

  if (details.length < 10) {
    setResolutionError(
      "Please enter at least 10 characters describing the resolution."
    );
    return;
  }

  try {
    setResolutionSaving(true);
    setResolutionError("");

    await updateIncidentStatus(resolutionIncidentId, {
      status: "resolved",
      resolution_details: details,
      description: details,
    });

    setResolutionIncidentId(null);
    setResolutionDetails("");

    await loadIncidents();
  } catch (err) {
    setResolutionError(
      err.message || "Unable to resolve this incident."
    );
  } finally {
    setResolutionSaving(false);
  }
}

  async function openHistory(incidentId) {
    try {
      const data = await getIncidentHistory(incidentId);
      setSelectedHistory(data);
    } catch (err) {
      alert(err.message || "Unable to load history.");
    }
  }

  if (loading) {
    return <p className="text-slate-500">Loading department incidents...</p>;
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          {section === "history" ? "Incident History" : "Assigned Incidents"}
        </h2>

        <p className="text-sm text-slate-500">
          View and manage incidents assigned to your department.
        </p>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="space-y-4">
        {incidents.map((incident) => (
          <div
            key={incident.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900">
                  #{incident.id} — {incident.title}
                </h3>

                <p className="mt-1 text-sm text-slate-600">
                  {incident.description}
                </p>

                {incident.status === "resolved" && incident.resolution_details && (
  <div className="mt-3 rounded-xl border border-green-200 bg-green-50 p-4">
    <p className="font-semibold text-green-800">
      Resolution Details
    </p>

    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-green-900">
      {incident.resolution_details}
    </p>

    {incident.resolved_at && (
      <p className="mt-2 text-xs text-green-700">
        Resolved: {new Date(incident.resolved_at).toLocaleString()}
      </p>
    )}
  </div>
)}

                
<div className="mt-2 space-y-2">
  <p className="text-xs text-slate-500">
    Location: {incident.location}
  </p>

  {incident.latitude != null && incident.longitude != null ? (
    <a
      href={`https://www.google.com/maps?q=${incident.latitude},${incident.longitude}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:underline"
    >
      <MapPin size={16} />
      View Emergency Location on Google Maps
    </a>
  ) : incident.incident_type === "sos" ? (
    <p className="text-xs font-medium text-amber-700">
      GPS location unavailable
    </p>
  ) : null}
  </div>
<IncidentEvidenceGallery incidentId={incident.id} />
              </div>

              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold capitalize text-blue-800">
                {incident.status?.replace("_", " ")}
              </span>
            </div>

            {section !== "history" && (
              <div className="mt-4 flex flex-wrap gap-3">
                <select
                  value={incident.status}
                  onChange={(e) =>
                    handleStatusChange(incident.id, e.target.value)
                  }
                  className="rounded-lg border border-slate-200 p-2 text-sm"
                >
                  {[
                    "acknowledged",
                    "in_progress",
                    "resolved",
                  ].map((status) => (
                    <option key={status} value={status}>
                      {status.replace("_", " ")}
                    </option>
                  ))}
                </select>

                <button
                  onClick={() => openHistory(incident.id)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-blue-800 hover:bg-slate-50"
                >
                  View History
                </button>
              </div>
            )}

            {section === "history" && (
              <button
                onClick={() => openHistory(incident.id)}
                className="mt-4 text-sm font-medium text-blue-800 hover:underline"
              >
                View History
              </button>
            )}
          </div>
        ))}

        {incidents.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
            No incidents found for your department.
          </div>
        )}
      </div>
        {resolutionIncidentId !== null && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <form
      onSubmit={handleResolutionSubmit}
      className="w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-xl"
    >
      <div>
        <h3 className="text-lg font-bold text-slate-900">
          Resolve Incident #{resolutionIncidentId}
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          Explain what action was taken to resolve this incident.
        </p>
      </div>

      <textarea
        value={resolutionDetails}
        onChange={(e) => setResolutionDetails(e.target.value)}
        rows={5}
        maxLength={5000}
        minLength={10}
        required
        placeholder="Describe the resolution..."
        className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-blue-500 focus:outline-none"
      />

      <p className="text-xs text-slate-500">
        Minimum 10 characters. Maximum 5000 characters.
      </p>

      {resolutionError && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {resolutionError}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={() => {
            setResolutionIncidentId(null);
            setResolutionDetails("");
            setResolutionError("");
          }}
          disabled={resolutionSaving}
          className="rounded-xl border border-slate-300 px-4 py-2 text-slate-700"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={resolutionSaving || resolutionDetails.trim().length < 10}
          className="rounded-xl bg-green-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
        >
          {resolutionSaving ? "Saving..." : "Confirm Resolution"}
        </button>
      </div>
    </form>
  </div>
)}
      {selectedHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Incident History
              </h3>

              <button
                onClick={() => setSelectedHistory(null)}
                className="rounded-lg px-3 py-1 text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            {(Array.isArray(selectedHistory)
              ? selectedHistory
              : selectedHistory.items || []
            ).map((item) => (
              <div
                key={item.id}
                className="mb-3 rounded-xl border border-slate-200 p-4"
              >
                <p className="font-semibold text-slate-900">
                  {item.action || "Incident updated"}
                </p>

                <p className="mt-1 text-sm text-slate-600">
                  {item.description}
                </p>

               

                <p className="mt-2 text-xs text-slate-400">
                  {item.created_at || item.timestamp || ""}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


export default function Dashboard() {
  const { user, logout } = useAuth();
  const { lastMessage } = useWebSocket();
  const role = user?.role;
  const [notificationSoundEnabled, setNotificationSoundEnabled] =
  useState(false);

const audioContextRef = useRef(null);

const notificationAudioRef = useRef(null);
const processedNotificationRef = useRef(null);
useEffect(() => {
  notificationAudioRef.current = new Audio(
    "/sounds/notification.mp3"
  );

  notificationAudioRef.current.volume = 0.9;

  return () => {
    notificationAudioRef.current?.pause();
    notificationAudioRef.current = null;
  };
}, []);

const toggleNotificationSound = async () => {
  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    alert("Notification sound is not supported by this browser.");
    return;
  }

  if (!notificationSoundEnabled) {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContextClass();
      }

      await audioContextRef.current.resume();
      setNotificationSoundEnabled(true);
      localStorage.setItem("campusshield_notification_sound", "true");
    } catch (error) {
      console.error("Unable to enable notification sound:", error);
    }
  } else {
    setNotificationSoundEnabled(false);
    localStorage.setItem("campusshield_notification_sound", "false");
  }
};

useEffect(() => {
  if (lastMessage?.type !== "notification") {
    return;
  }

  // Prevent replaying the same notification when the toggle changes.
  if (processedNotificationRef.current === lastMessage) {
    return;
  }

  // Mark it processed even when sound is OFF.
  processedNotificationRef.current = lastMessage;

  if (!notificationSoundEnabled) {
    return;
  }

  const notification = lastMessage.notification || {};

  console.log("FULL WEBSOCKET MESSAGE:", lastMessage);
  console.log("NOTIFICATION DETAILS:", notification);

  const notificationDetails = [
    notification.notification_type,
    notification.title,
    notification.message,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const isEmergency =
    notificationDetails.includes("emergency_sos") ||
    notificationDetails.includes("emergency sos") ||
    notificationDetails.includes("sos");

  const isFireOrSmoke =
    /\b(fire|smoke)\b/.test(notificationDetails);

  if (isEmergency || isFireOrSmoke) {
    const audio = notificationAudioRef.current;

    if (!audio) return;

    audio.pause();
    audio.currentTime = 0;

    audio.play().catch((error) => {
      console.error("Emergency sound playback failed:", error);
    });

    return;
  }

  // Original single beep for all other notifications.
  const audioContext = audioContextRef.current;

  if (!audioContext || audioContext.state !== "running") {
    return;
  }

  try {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(
      880,
      audioContext.currentTime
    );

    gain.gain.setValueAtTime(
      0.0001,
      audioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
      0.12,
      audioContext.currentTime + 0.02
    );

    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      audioContext.currentTime + 0.18
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.2);
  } catch (error) {
    console.error("Notification sound failed:", error);
  }
}, [lastMessage, notificationSoundEnabled]);

  const [activeSection, setActiveSection] = useState("dashboard");

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState("");

  
  useEffect(() => {
    if (user?.role !== "admin" && user?.role !== "department") {
      return;
    }

    async function loadStats() {
      try {
        setStatsLoading(true);
        setStatsError("");

        const data =
          user.role === "admin"
            ? await getAdminSummary()
            : await getDepartmentSummary();

        setStats(data);
      } catch (err) {
        setStatsError(
          err.message || "Unable to load dashboard statistics."
        );
      } finally {
        setStatsLoading(false);
      }
    }

    loadStats();
  }, [user?.role, user?.department_id]);
useEffect(() => {
  if (
    lastMessage?.type !== "notification" ||
    (user?.role !== "admin" && user?.role !== "department")
  ) {
    return;
  }

  async function refreshStats() {
    try {
      const data =
        user.role === "admin"
          ? await getAdminSummary()
          : await getDepartmentSummary();

      setStats(data);
      setStatsError("");
    } catch (err) {
      setStatsError(
        err.message || "Unable to refresh dashboard statistics."
      );
    }
  }

  refreshStats();
}, [lastMessage, user?.role]);

  if (role === "student" || role === "lecturer") {
    return <ReporterDashboard />;
  }

  const config = dashboardConfig[role] || dashboardConfig.admin;

const isSecurityDepartment =
  role === "department" && Number(user?.department_id) === 1;

const menuItems =
  role === "admin"
    ? adminMenuItems
    : isSecurityDepartment
      ? [
          ...departmentMenuItems.slice(0, 3),
          {
            id: "monitoring",
            label: "CCTV Monitoring",
            icon: Camera,
          },
          {
            id: "ai-alerts",
            label: "AI Alert Verification",
            icon: ClipboardCheck,
          },
          ...departmentMenuItems.slice(3),
        ]
      : departmentMenuItems;

  const details = sectionDetails[role]?.[activeSection];

  return (
    <DashboardLayout
      user={user}
      logout={logout}
      title={config.title}
      description={config.description}
      menuItems={menuItems}
      activeSection={activeSection}
      onNavigate={setActiveSection}
    >
      <div className="mb-4 flex justify-end">
  <button
    type="button"
    onClick={toggleNotificationSound}
    aria-pressed={notificationSoundEnabled}
    className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
      notificationSoundEnabled
        ? "bg-green-100 text-green-800 hover:bg-green-200"
        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
    }`}
  >
    {notificationSoundEnabled
      ? "🔔 Notification Sound On"
      : "🔕 Enable Notification Sound"}
  </button>
</div>
      {activeSection === "dashboard" ? (
        <Overview
          config={config}
          user={user}
          stats={stats}
          statsLoading={statsLoading}
          statsError={statsError}
        />
      ) : role === "admin" && activeSection === "departments" ? (
        <AdminDepartmentSection />
      ) : role === "admin" && activeSection === "users" ? (
        <AdminUserSection />
      ) : role === "admin" && activeSection === "incidents" ? (
        <AdminIncidentSection />
      ) : role === "admin" && activeSection === "assignments" ? (
        <AdminAssignmentSection />
      ) : role === "admin" && activeSection === "analytics" ? (
        <AdminAnalyticsSection />
      ) : (role === "admin" || isSecurityDepartment) &&
        activeSection === "monitoring" ? (
        <CameraManagementSection readOnly={role !== "admin"} />
      ) : (role === "admin" || isSecurityDepartment) &&
        activeSection === "ai-alerts" ? (
        <AIAlertsSection />
      ) : role === "admin" && activeSection === "notifications" ? (
        <DepartmentNotificationsSection
          title="Campus Notifications"
          description="View all campus safety notifications, including SOS alerts, incident assignments and status updates."
          loadingMessage="Loading campus notifications..."
          emptyMessage="No campus notifications are available yet."
        />
      ) : role === "department" &&
        (activeSection === "incidents" || activeSection === "history") ? (
        <DepartmentIncidentSection section={activeSection} />
      ) : role === "department" && activeSection === "notifications" ? (
        <DepartmentNotificationsSection />
      ) : details ? (
        <ModulePlaceholder details={details} />
      ) : (
        <ModulePlaceholder
          details={{
            title: "Module",
            description: "This module is not available.",
            icon: UserRound,
          }}
        />
      )}
    </DashboardLayout>
  );
}

