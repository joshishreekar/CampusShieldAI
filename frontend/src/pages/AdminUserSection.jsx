
import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Search,
  Plus,
  RefreshCw,
  Pencil,
  UserCheck,
  UserX,
  X,
  GraduationCap,
  Building2,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import {
  getUsers,
  createLecturer,
  updateUser,
  updateUserStatus,
} from "../services/userService";

import { getDepartments } from "../services/departmentService";

const roleLabels = {
  admin: "Admin",
  department: "Department",
  lecturer: "Lecturer",
  student: "Student",
};

const roleStyles = {
  admin: "bg-purple-100 text-purple-700",
  department: "bg-blue-100 text-blue-700",
  lecturer: "bg-indigo-100 text-indigo-700",
  student: "bg-green-100 text-green-700",
};

export default function AdminUserSection() {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modal, setModal] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [saving, setSaving] = useState(false);

  const [lecturerForm, setLecturerForm] = useState({
    full_name: "",
    username: "",
    email: "",
    password: "",
  });

  const [editForm, setEditForm] = useState({
    full_name: "",
    username: "",
    email: "",
  });

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [userData, departmentData] = await Promise.all([
        getUsers(),
        getDepartments(true),
      ]);

      setUsers(userData);
      setDepartments(departmentData);
    } catch (err) {
      setError(err.message || "Unable to load users");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const searchValue = search.toLowerCase();

      const matchesSearch =
        user.full_name.toLowerCase().includes(searchValue) ||
        user.username.toLowerCase().includes(searchValue) ||
        user.email.toLowerCase().includes(searchValue);

      const matchesRole =
        roleFilter === "all" || user.role === roleFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && user.is_active) ||
        (statusFilter === "inactive" && !user.is_active);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const activeCount = users.filter((user) => user.is_active).length;
  const inactiveCount = users.length - activeCount;

  function getDepartmentName(departmentId) {
    if (!departmentId) return "—";

    const department = departments.find(
      (item) => item.id === departmentId
    );

    return department?.name || "Unknown department";
  }

  function openEditModal(user) {
    setSelectedUser(user);
    setEditForm({
      full_name: user.full_name,
      username: user.username,
      email: user.email,
    });
    setError("");
    setSuccess("");
    setModal("edit");
  }

  function openLecturerModal() {
    setLecturerForm({
      full_name: "",
      username: "",
      email: "",
      password: "",
    });
    setError("");
    setSuccess("");
    setModal("create");
  }

  async function handleCreateLecturer(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      await createLecturer(lecturerForm);

      setModal("");
      setSuccess("Lecturer account created successfully.");
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to create lecturer");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateUser(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      await updateUser(selectedUser.id, editForm);

      setModal("");
      setSuccess("User details updated successfully.");
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to update user");
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(user) {
    const action = user.is_active ? "deactivate" : "activate";

    if (!window.confirm(`Are you sure you want to ${action} ${user.full_name}?`)) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      await updateUserStatus(user.id, !user.is_active);

      setSuccess(`User account ${action}d successfully.`);
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to update account status");
    }
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Manage Users
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage student, lecturer and department accounts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={loadData}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={openLecturerModal}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus size={17} />
            Add Lecturer
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Users"
          value={users.length}
          icon={Users}
          color="blue"
        />
        <SummaryCard
          title="Students"
          value={users.filter((u) => u.role === "student").length}
          icon={GraduationCap}
          color="green"
        />
        <SummaryCard
          title="Lecturers"
          value={users.filter((u) => u.role === "lecturer").length}
          icon={UserRound}
          color="indigo"
        />
        <SummaryCard
          title="Active / Inactive"
          value={`${activeCount} / ${inactiveCount}`}
          icon={ShieldCheck}
          color="purple"
        />
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, username or email"
              className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="all">All Roles</option>
            <option value="admin">Admin</option>
            <option value="department">Department</option>
            <option value="lecturer">Lecturer</option>
            <option value="student">Student</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="all">All Account Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* User table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="font-semibold text-slate-800">
              User Accounts
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Showing {filteredUsers.length} of {users.length} accounts
            </p>
          </div>
          <Users size={21} className="text-slate-400" />
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading user accounts...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No users found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Username</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-800">
                        {user.full_name}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {user.email}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {user.username}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          roleStyles[user.role] || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {roleLabels[user.role] || user.role}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {user.role === "department"
                        ? getDepartmentName(user.department_id)
                        : "—"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          user.is_active
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {user.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(user)}
                          title="Edit user"
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => handleStatusChange(user)}
                          title={user.is_active ? "Deactivate" : "Activate"}
                          className={`rounded-lg border p-2 ${
                            user.is_active
                              ? "border-red-200 text-red-600 hover:bg-red-50"
                              : "border-green-200 text-green-600 hover:bg-green-50"
                          }`}
                        >
                          {user.is_active ? (
                            <UserX size={16} />
                          ) : (
                            <UserCheck size={16} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Lecturer Modal */}
      {modal === "create" && (
        <Modal title="Create Lecturer Account" onClose={() => setModal("")}>
          <form onSubmit={handleCreateLecturer} className="space-y-4">
            <FormField
              label="Full Name"
              value={lecturerForm.full_name}
              onChange={(value) =>
                setLecturerForm({ ...lecturerForm, full_name: value })
              }
              placeholder="Enter lecturer name"
            />

            <FormField
              label="Username"
              value={lecturerForm.username}
              onChange={(value) =>
                setLecturerForm({ ...lecturerForm, username: value })
              }
              placeholder="Enter username"
            />

            <FormField
              label="Email"
              type="email"
              value={lecturerForm.email}
              onChange={(value) =>
                setLecturerForm({ ...lecturerForm, email: value })
              }
              placeholder="Enter email address"
            />

            <FormField
              label="Temporary Password"
              type="password"
              value={lecturerForm.password}
              onChange={(value) =>
                setLecturerForm({ ...lecturerForm, password: value })
              }
              placeholder="Minimum 8 characters"
            />

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModal("")}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>

              <button
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Creating..." : "Create Account"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit User Modal */}
      {modal === "edit" && selectedUser && (
        <Modal title="Edit User Details" onClose={() => setModal("")}>
          <form onSubmit={handleUpdateUser} className="space-y-4">
            <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
              Role: <strong>{roleLabels[selectedUser.role]}</strong>
              {selectedUser.role === "department" && (
                <p className="mt-1">
                  {getDepartmentName(selectedUser.department_id)}
                </p>
              )}
            </div>

            <FormField
              label="Full Name"
              value={editForm.full_name}
              onChange={(value) =>
                setEditForm({ ...editForm, full_name: value })
              }
            />

            <FormField
              label="Username"
              value={editForm.username}
              onChange={(value) =>
                setEditForm({ ...editForm, username: value })
              }
            />

            <FormField
              label="Email"
              type="email"
              value={editForm.email}
              onChange={(value) =>
                setEditForm({ ...editForm, email: value })
              }
            />

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModal("")}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>

              <button
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function SummaryCard({ title, value, icon: Icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    indigo: "bg-indigo-50 text-indigo-600",
    purple: "bg-purple-50 text-purple-600",
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-slate-800">
            {value}
          </h3>
        </div>
        <div className={`rounded-xl p-3 ${colors[color]}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-800">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function FormField({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        type={type}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
      />
    </div>
  );
}
