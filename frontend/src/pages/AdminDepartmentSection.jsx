
import { useEffect, useState } from "react";
import {
  Building2,
  Plus,
  Pencil,
  Power,
  Users,
  UserPlus,
  RefreshCw,
  X,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import {
  getDepartments,
  createDepartment,
  updateDepartment,
  updateDepartmentStatus,
  createDepartmentAccount,
  getDepartmentAccounts,
} from "../services/departmentService";

const emptyDepartment = {
  code: "",
  name: "",
  description: "",
};

const emptyAccount = {
  full_name: "",
  username: "",
  email: "",
  password: "",
};

export default function AdminDepartmentSection() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showDepartmentForm, setShowDepartmentForm] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [departmentForm, setDepartmentForm] = useState(emptyDepartment);

  const [accountDepartment, setAccountDepartment] = useState(null);
  const [accountForm, setAccountForm] = useState(emptyAccount);

  const [expandedDepartment, setExpandedDepartment] = useState(null);
  const [accounts, setAccounts] = useState({});
  const [accountLoading, setAccountLoading] = useState(null);

  async function loadDepartments() {
    try {
      setLoading(true);
      setError("");

      const data = await getDepartments(true);
      setDepartments(data);
    } catch (err) {
      setError(err.message || "Unable to load departments");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDepartments();
  }, []);

  function openCreateForm() {
    setEditingDepartment(null);
    setDepartmentForm(emptyDepartment);
    setShowDepartmentForm(true);
    setError("");
    setSuccess("");
  }

  function openEditForm(department) {
    setEditingDepartment(department);
    setDepartmentForm({
      code: department.code,
      name: department.name,
      description: department.description || "",
    });
    setShowDepartmentForm(true);
    setError("");
    setSuccess("");
  }

  async function handleDepartmentSubmit(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        code: departmentForm.code.trim(),
        name: departmentForm.name.trim(),
        description: departmentForm.description.trim() || null,
      };

      if (editingDepartment) {
        await updateDepartment(editingDepartment.id, payload);
        setSuccess("Department updated successfully.");
      } else {
        await createDepartment(payload);
        setSuccess("Department created successfully.");
      }

      setShowDepartmentForm(false);
      setEditingDepartment(null);
      setDepartmentForm(emptyDepartment);

      await loadDepartments();
    } catch (err) {
      setError(err.message || "Unable to save department");
    } finally {
      setSaving(false);
    }
  }

  async function handleDepartmentStatus(department) {
    const action = department.is_active ? "deactivate" : "activate";

    if (
      !window.confirm(
        `Are you sure you want to ${action} ${department.name}?`
      )
    ) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      await updateDepartmentStatus(
        department.id,
        !department.is_active
      );

      setSuccess(`${department.name} ${action}d successfully.`);
      await loadDepartments();
    } catch (err) {
      setError(err.message || "Unable to update department status");
    }
  }

  async function toggleAccounts(department) {
    if (expandedDepartment === department.id) {
      setExpandedDepartment(null);
      return;
    }

    setExpandedDepartment(department.id);

    if (accounts[department.id]) {
      return;
    }

    try {
      setAccountLoading(department.id);

      const data = await getDepartmentAccounts(department.id);

      setAccounts((previous) => ({
        ...previous,
        [department.id]: data,
      }));
    } catch (err) {
      setError(err.message || "Unable to load department accounts");
    } finally {
      setAccountLoading(null);
    }
  }

  function openAccountForm(department) {
    setAccountDepartment(department);
    setAccountForm(emptyAccount);
    setError("");
    setSuccess("");
  }

  async function handleAccountSubmit(event) {
    event.preventDefault();

    if (!accountDepartment) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await createDepartmentAccount({
        full_name: accountForm.full_name.trim(),
        username: accountForm.username.trim(),
        email: accountForm.email.trim(),
        password: accountForm.password,
        department_id: accountDepartment.id,
      });

      setSuccess(
        `Login account created for ${accountDepartment.name}.`
      );

      setAccountForm(emptyAccount);
      setAccountDepartment(null);

      const data = await getDepartmentAccounts(accountDepartment.id);

      setAccounts((previous) => ({
        ...previous,
        [accountDepartment.id]: data,
      }));

      setExpandedDepartment(accountDepartment.id);
    } catch (err) {
      setError(err.message || "Unable to create department account");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Manage Departments
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create departments, manage access and department login accounts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={loadDepartments}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={openCreateForm}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-900"
          >
            <Plus size={17} />
            Add Department
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          {success}
        </div>
      )}

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Total Departments</p>
            <Building2 className="text-blue-800" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {departments.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Active Departments</p>
            <CheckCircle2 className="text-green-600" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {departments.filter((d) => d.is_active).length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Inactive Departments</p>
            <Power className="text-orange-600" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {departments.filter((d) => !d.is_active).length}
          </p>
        </div>
      </div>

      {/* Department list */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="font-bold text-slate-900">
            Campus Departments
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Manage departments and their login accounts.
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading departments...
          </div>
        ) : departments.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No departments found.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {departments.map((department) => (
              <div key={department.id}>
                <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="rounded-xl bg-blue-50 p-3 text-blue-900">
                      <Building2 size={22} />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-slate-900">
                          {department.name}
                        </h4>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            department.is_active
                              ? "bg-green-100 text-green-700"
                              : "bg-orange-100 text-orange-700"
                          }`}
                        >
                          {department.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>

                      <p className="mt-1 text-xs font-semibold text-slate-500">
                        Code: {department.code}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        {department.description || "No description provided"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => toggleAccounts(department)}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Users size={15} />
                      Accounts
                      {expandedDepartment === department.id ? (
                        <ChevronUp size={15} />
                      ) : (
                        <ChevronDown size={15} />
                      )}
                    </button>

                    <button
                      onClick={() => openAccountForm(department)}
                      disabled={!department.is_active}
                      className="inline-flex items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <UserPlus size={15} />
                      Add Login
                    </button>

                    <button
                      onClick={() => openEditForm(department)}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <button
                      onClick={() => handleDepartmentStatus(department)}
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                        department.is_active
                          ? "border-red-200 text-red-700 hover:bg-red-50"
                          : "border-green-200 text-green-700 hover:bg-green-50"
                      }`}
                    >
                      <Power size={15} />
                      {department.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </div>

                {/* Department accounts */}
                {expandedDepartment === department.id && (
                  <div className="border-t border-slate-100 bg-slate-50 px-5 py-4">
                    <h5 className="mb-3 text-sm font-bold text-slate-800">
                      Department Login Accounts
                    </h5>

                    {accountLoading === department.id ? (
                      <p className="text-sm text-slate-500">
                        Loading accounts...
                      </p>
                    ) : (accounts[department.id] || []).length === 0 ? (
                      <p className="text-sm text-slate-500">
                        No department login accounts found.
                      </p>
                    ) : (
                      <div className="grid gap-3 md:grid-cols-2">
                        {accounts[department.id].map((account) => (
                          <div
                            key={account.id}
                            className="rounded-xl border border-slate-200 bg-white p-4"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-semibold text-slate-900">
                                {account.full_name}
                              </p>
                              <span
                                className={`rounded-full px-2 py-1 text-xs ${
                                  account.is_active
                                    ? "bg-green-100 text-green-700"
                                    : "bg-red-100 text-red-700"
                                }`}
                              >
                                {account.is_active ? "Active" : "Inactive"}
                              </span>
                            </div>

                            <p className="mt-2 text-sm text-slate-600">
                              Username: {account.username}
                            </p>
                            <p className="text-sm text-slate-600">
                              Email: {account.email}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Department Modal */}
      {showDepartmentForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  {editingDepartment ? "Edit Department" : "Add Department"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Enter the department information.
                </p>
              </div>

              <button
                onClick={() => setShowDepartmentForm(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleDepartmentSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  Department Code
                </label>
                <input
                  required
                  minLength={2}
                  maxLength={50}
                  value={departmentForm.code}
                  onChange={(e) =>
                    setDepartmentForm({
                      ...departmentForm,
                      code: e.target.value,
                    })
                  }
                  placeholder="Example: LIBRARY"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-800"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  Department Name
                </label>
                <input
                  required
                  minLength={2}
                  maxLength={150}
                  value={departmentForm.name}
                  onChange={(e) =>
                    setDepartmentForm({
                      ...departmentForm,
                      name: e.target.value,
                    })
                  }
                  placeholder="Enter department name"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-800"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={departmentForm.description}
                  onChange={(e) =>
                    setDepartmentForm({
                      ...departmentForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="Describe department responsibilities"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-800"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDepartmentForm(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Department Login Modal */}
      {accountDepartment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  Create Department Login
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {accountDepartment.name}
                </p>
              </div>

              <button
                onClick={() => setAccountDepartment(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAccountSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  Full Name
                </label>
                <input
                  required
                  minLength={2}
                  maxLength={150}
                  value={accountForm.full_name}
                  onChange={(e) =>
                    setAccountForm({
                      ...accountForm,
                      full_name: e.target.value,
                    })
                  }
                  placeholder="Department account holder name"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-800"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  Username
                </label>
                <input
                  required
                  minLength={3}
                  maxLength={50}
                  value={accountForm.username}
                  onChange={(e) =>
                    setAccountForm({
                      ...accountForm,
                      username: e.target.value,
                    })
                  }
                  placeholder="Enter username"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-800"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  Email
                </label>
                <input
                  required
                  type="email"
                  value={accountForm.email}
                  onChange={(e) =>
                    setAccountForm({
                      ...accountForm,
                      email: e.target.value,
                    })
                  }
                  placeholder="department@college.edu"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-800"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  Password
                </label>
                <input
                  required
                  type="password"
                  minLength={8}
                  maxLength={128}
                  value={accountForm.password}
                  onChange={(e) =>
                    setAccountForm({
                      ...accountForm,
                      password: e.target.value,
                    })
                  }
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-800"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAccountDepartment(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Login"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

