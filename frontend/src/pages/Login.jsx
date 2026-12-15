
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const user = await login(username, password);

      const rolePaths = {
        admin: "/admin",
        department: "/department",
        lecturer: "/lecturer",
        student: "/student",
      };

      navigate(rolePaths[user.role] || "/login", {
        replace: true,
      });
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 lg:grid lg:grid-cols-2">

      {/* Left branding section */}
      <section className="relative hidden overflow-hidden bg-blue-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -bottom-40 -left-32 h-96 w-96 rounded-full border border-white/10" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="rounded-xl bg-white/10 p-3">
            <ShieldCheck size={32} />
          </div>
          <div>
            <h1 className="text-2xl font-bold">CampusShield</h1>
            <p className="text-xs text-blue-200">
              Campus Safety Management
              | Designed By LKJ Studio
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-blue-300">
            Proudhadevaraya Institute of Technology
          </p>

          <h2 className="text-5xl font-extrabold leading-tight">
            A safer campus starts with{" "}
            <span className="text-blue-300">you.</span>
          </h2>

          <p className="mt-6 text-lg leading-8 text-blue-100/80">
            One connected platform for emergency alerts,
            safety complaints, department coordination and
            intelligent campus monitoring.
          </p>

          <div className="mt-10 flex flex-wrap gap-3">
            {["Admin", "Department", "Lecturer", "Student"].map(
              (role) => (
                <span
                  key={role}
                  className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm"
                >
                  {role}
                </span>
              )
            )}
          </div>
        </div>

        <p className="relative z-10 text-sm text-blue-200">
          CampusShield · Development Version 1.0
        </p>
      </section>

      {/* Login form */}
      <section className="flex min-h-screen items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">

          <div className="mb-8 text-center lg:hidden">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-950 text-white">
              <ShieldCheck size={30} />
            </div>
            <h1 className="text-2xl font-bold text-slate-950">
              CampusShield
            </h1>
            <p className="text-sm text-slate-500">
              Campus Emergency & Safety Management
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-9">

            <div className="mb-8">
              <div className="mb-4 inline-flex rounded-xl bg-blue-50 p-3 text-blue-900">
                <LockKeyhole size={25} />
              </div>

              <h2 className="text-3xl font-bold tracking-tight text-slate-950">
                Welcome back
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Sign in to access your CampusShield account.
              </p>
            </div>

            {error && (
              <div className="mb-5 flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <ShieldAlert size={19} className="shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Username or Email
                </label>

                <div className="flex items-center rounded-xl border border-slate-300 px-3 focus-within:border-blue-700 focus-within:ring-2 focus-within:ring-blue-100">
                  <UserRound size={19} className="text-slate-400" />

                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter username or email"
                    className="w-full bg-transparent px-3 py-3.5 text-sm outline-none"
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Password
                </label>

                <div className="flex items-center rounded-xl border border-slate-300 px-3 focus-within:border-blue-700 focus-within:ring-2 focus-within:ring-blue-100">
                  <LockKeyhole size={19} className="text-slate-400" />

                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full bg-transparent px-3 py-3.5 text-sm outline-none"
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="p-1 text-slate-400 hover:text-slate-700"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-950 py-3.5 font-semibold text-white shadow-lg shadow-blue-950/20 transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Signing in..." : "Sign in"}
                {!submitting && <ArrowRight size={19} />}
              </button>

            </form>

            <div className="mt-7 border-t border-slate-100 pt-6 text-center">
              <p className="text-sm text-slate-500">
                Student or Lecturer?
              </p>

              <Link
                to="/register"
                className="mt-2 inline-block font-semibold text-blue-800 hover:text-blue-950"
              >
                Create your account
              </Link>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            Authorized CampusShield users only.
          </p>
        </div>
      </section>
    </main>
  );
}
