
import { useState } from "react";
import {
  ShieldCheck,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
} from "lucide-react";

export default function DashboardLayout({
  user,
  logout,
  title,
  description,
  menuItems,
  activeSection,
  onNavigate,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleNavigation(section) {
    onNavigate(section);
    setMobileOpen(false);
  }

  return (
    <div className="min-h-screen bg-slate-100">

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-blue-950 p-2 text-white">
            <ShieldCheck size={22} />
          </div>
          <span className="text-lg font-bold text-slate-950">
            CampusShield
          </span>
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg p-2 hover:bg-slate-100"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </header>

      <div className="flex min-h-screen">

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-blue-950 text-white transition-transform duration-300 lg:translate-x-0 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {/* Logo */}
          <div className="flex items-center gap-3 border-b border-white/10 px-6 py-6">
            <div className="rounded-xl bg-white/10 p-2.5">
              <ShieldCheck size={27} />
            </div>

            <div>
              <h1 className="text-xl font-bold">CampusShield</h1>
              <p className="text-xs text-blue-200">
                Campus Safety Management
              </p>
              <p className="text-xs text-blue-200">
                Developed by Shreekar Joshi
              </p>
            </div>
          </div>

          {/* User information */}
          <div className="border-b border-white/10 px-6 py-5">
            <p className="text-sm font-semibold">
              {user?.full_name}
            </p>
            <p className="mt-1 text-xs capitalize text-blue-200">
              {user?.role} Account
            </p>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-2 overflow-y-auto px-4 py-6">
            <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-blue-300">
              Main Menu
            </p>

            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigation(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                    active
                      ? "bg-white text-blue-950 shadow"
                      : "text-blue-100 hover:bg-white/10"
                  }`}
                >
                  <Icon size={19} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Logout */}
          <div className="border-t border-white/10 p-4">
            <button
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-200 transition hover:bg-red-500/20 hover:text-white"
            >
              <LogOut size={19} />
              Logout
            </button>
          </div>
        </aside>

        {/* Mobile overlay */}
        {mobileOpen && (
          <button
            className="fixed inset-0 z-30 bg-black/40 lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          />
        )}

        {/* Main content */}
        <main className="min-w-0 flex-1 lg:ml-72">
          {/* Desktop top bar */}
          <header className="hidden items-center justify-between border-b border-slate-200 bg-white px-8 py-5 lg:flex">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {title}
              </h2>
              <p className="text-sm text-slate-500">
                {description}
              </p>
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-600">
              <LayoutDashboard size={18} />
              CampusShield Portal
            </div>
          </header>

          <div className="p-4 sm:p-6 lg:p-8">
            {children}
          </div>

          <footer className="px-6 pb-6 text-center text-xs text-slate-400">
            CampusShield · AI-Powered Campus Emergency & Safety Management System
            <br />
            © 2026 Shreekar Joshi. All Rights Reserved.
          </footer>
          
        </main>

      </div>
    </div>
  );
}
