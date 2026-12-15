
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  ShieldAlert,
  BrainCircuit,
  Camera,
  MapPin,
  BellRing,
  ClipboardList,
  ArrowRight,
  CheckCircle2,
  Activity,
  Users,
  Building2,
  Menu,
  X,
  LockKeyhole,
  Zap,
} from "lucide-react";
import { useState } from "react";

const features = [
  {
    icon: ShieldAlert,
    title: "Emergency SOS",
    description:
      "Send emergency alerts and help campus responders identify situations that need immediate attention.",
    color: "text-rose-600",
    bg: "bg-rose-50",
  },
  {
    icon: BrainCircuit,
    title: "AI-Powered Intelligence",
    description:
      "Intelligent complaint categorization and priority recommendations help incidents reach the right department.",
    color: "text-violet-600",
    bg: "bg-violet-50",
  },
  {
    icon: Camera,
    title: "Smart Camera Monitoring",
    description:
      "Monitor authorized camera sources and review AI-generated safety alerts.",
    color: "text-blue-600",
    bg: "bg-blue-50",
  },
  {
    icon: ClipboardList,
    title: "Incident Management",
    description:
      "Report incidents, attach supporting evidence and follow progress through resolution.",
    color: "text-emerald-600",
    bg: "bg-emerald-50",
  },
  {
    icon: BellRing,
    title: "Real-Time Notifications",
    description:
      "Keep relevant users and departments informed as incidents and responses progress.",
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
  {
    icon: Building2,
    title: "Department Coordination",
    description:
      "Connect campus departments through organized incident assignment and tracking.",
    color: "text-cyan-600",
    bg: "bg-cyan-50",
  },
];

const steps = [
  {
    number: "01",
    title: "Report",
    description: "Submit a safety complaint or send an SOS alert.",
    icon: ClipboardList,
  },
  {
    number: "02",
    title: "Analyze",
    description: "AI assists with categorization and priority recommendations.",
    icon: BrainCircuit,
  },
  {
    number: "03",
    title: "Respond",
    description: "The responsible department reviews and handles the incident.",
    icon: Activity,
  },
  {
    number: "04",
    title: "Resolve",
    description: "Track progress and follow the incident through resolution.",
    icon: CheckCircle2,
  },
];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <main className="min-h-screen overflow-hidden bg-white text-slate-900">
      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
          <Link to="/" onClick={closeMenu} className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-950 text-white shadow-lg shadow-blue-950/20">
              <ShieldCheck size={26} />
            </div>
            <div>
              <p className="text-xl font-extrabold tracking-tight text-blue-950">
                CampusShield
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                Campus Safety System
              </p>
              <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-blue-700">
               Developed by Shreekar Joshi
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            <a href="#home" className="text-sm font-semibold text-blue-950">Home</a>
            <a href="#features" className="text-sm font-medium text-slate-600 transition hover:text-blue-950">Features</a>
            <a href="#how-it-works" className="text-sm font-medium text-slate-600 transition hover:text-blue-950">How it works</a>
            <a href="#about" className="text-sm font-medium text-slate-600 transition hover:text-blue-950">About</a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              to="/login"
              className="rounded-xl px-5 py-3 text-sm font-bold text-blue-950 transition hover:bg-blue-50"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-950 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-950/20 transition hover:-translate-y-0.5 hover:bg-blue-900"
            >
              Get started <ArrowRight size={16} />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-xl p-2 text-blue-950 hover:bg-slate-100 md:hidden"
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X size={25} /> : <Menu size={25} />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-slate-100 bg-white px-5 py-5 shadow-lg md:hidden">
            <nav className="flex flex-col gap-4">
              <a href="#home" onClick={closeMenu} className="font-semibold">Home</a>
              <a href="#features" onClick={closeMenu} className="text-slate-600">Features</a>
              <a href="#how-it-works" onClick={closeMenu} className="text-slate-600">How it works</a>
              <a href="#about" onClick={closeMenu} className="text-slate-600">About</a>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <Link to="/login" onClick={closeMenu} className="rounded-xl border border-slate-200 py-3 text-center font-bold">Sign in</Link>
                <Link to="/register" onClick={closeMenu} className="rounded-xl bg-blue-950 py-3 text-center font-bold text-white">Register</Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Hero */}
      <section id="home" className="relative isolate overflow-hidden bg-[#071a3b]">
        <div className="absolute -right-40 -top-40 h-[550px] w-[550px] rounded-full border border-blue-300/10" />
        <div className="absolute -right-20 -top-20 h-[400px] w-[400px] rounded-full border border-blue-300/10" />
        <div className="absolute -bottom-64 -left-32 h-[500px] w-[500px] rounded-full bg-blue-500/10 blur-3xl" />
        <div className="absolute right-1/3 top-1/4 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:px-10 lg:py-28">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-xs font-bold tracking-wide text-cyan-200">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399]" />
              SMART CAMPUS SAFETY & EMERGENCY RESPONSE
            </div>

            <h1 className="max-w-2xl text-4xl font-black leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
              A safer campus.
              <br />
              A smarter{" "}
              <span className="bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent">
                response.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-blue-100/75 sm:text-lg">
              Bringing campus safety, intelligent monitoring and emergency
              coordination together in one connected platform. Because every
              second matters when safety is at stake.
            </p>

            <div className="mt-9 flex flex-col gap-4 sm:flex-row">
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-3 rounded-xl bg-cyan-400 px-7 py-4 font-extrabold text-blue-950 shadow-xl shadow-cyan-950/30 transition hover:-translate-y-1 hover:bg-cyan-300"
              >
                Access CampusShield <ArrowRight size={19} />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/5 px-7 py-4 font-bold text-white transition hover:bg-white/10"
              >
                Explore features
              </a>
            </div>

            <div className="mt-12 flex flex-wrap gap-x-7 gap-y-4 text-sm text-blue-100/80">
              <span className="flex items-center gap-2"><CheckCircle2 size={17} className="text-cyan-300" /> AI-assisted safety</span>
              <span className="flex items-center gap-2"><CheckCircle2 size={17} className="text-cyan-300" /> Connected departments</span>
              <span className="flex items-center gap-2"><CheckCircle2 size={17} className="text-cyan-300" /> Incident tracking</span>
            </div>
          </div>

          {/* Hero visual */}
          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-cyan-400/20 to-blue-600/10 blur-2xl" />
            <div className="relative rounded-[2rem] border border-white/15 bg-white/[0.08] p-4 shadow-2xl backdrop-blur-xl sm:p-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-5">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-cyan-300/15 p-2.5 text-cyan-200">
                    <ShieldCheck size={23} />
                  </div>
                  <div>
                    <p className="font-bold text-white">Campus Safety</p>
                    <p className="text-xs text-blue-200/70">Intelligent response platform</p>
                  </div>
                </div>
                <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Connected
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-[#102a52] p-4">
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-400/15 text-blue-300">
                    <ClipboardList size={21} />
                  </div>
                  <p className="text-2xl font-extrabold text-white">Reports</p>
                  <p className="mt-1 text-xs text-blue-200/65">Incident management</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#102a52] p-4">
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-400/15 text-violet-300">
                    <BrainCircuit size={21} />
                  </div>
                  <p className="text-2xl font-extrabold text-white">AI</p>
                  <p className="mt-1 text-xs text-blue-200/65">Intelligent assistance</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#102a52] p-4">
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-rose-400/15 text-rose-300">
                    <ShieldAlert size={21} />
                  </div>
                  <p className="text-2xl font-extrabold text-white">SOS</p>
                  <p className="mt-1 text-xs text-blue-200/65">Emergency reporting</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#102a52] p-4">
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-300">
                    <Camera size={21} />
                  </div>
                  <p className="text-2xl font-extrabold text-white">CCTV</p>
                  <p className="mt-1 text-xs text-blue-200/65">Camera monitoring</p>
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-white/10 bg-[#102a52] p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Activity size={17} className="text-cyan-300" />
                    Response workflow
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-200">Connected system</span>
                </div>
                <div className="mt-5 flex items-center justify-between gap-2">
                  {[
                    { label: "Report", icon: ClipboardList },
                    { label: "Analyze", icon: BrainCircuit },
                    { label: "Respond", icon: Users },
                    { label: "Resolve", icon: CheckCircle2 },
                  ].map((item, index) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.label} className="flex min-w-0 flex-1 flex-col items-center">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-300/10 text-cyan-200">
                          <Icon size={19} />
                        </div>
                        <span className="mt-2 text-[10px] font-semibold text-blue-100/80">{item.label}</span>
                        {index !== 3 && <div className="hidden" />}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-xl border border-cyan-300/15 bg-cyan-300/[0.07] p-3">
                <div className="rounded-lg bg-cyan-300/15 p-2 text-cyan-200">
                  <LockKeyhole size={17} />
                </div>
                <p className="text-xs leading-5 text-blue-100/80">
                  Role-based access for administrators, departments, lecturers and students.
                </p>
              </div>
            </div>

            <div className="absolute -left-5 top-1/3 hidden items-center gap-3 rounded-2xl border border-white/15 bg-[#102a52] p-3 shadow-xl sm:flex">
              <div className="rounded-xl bg-emerald-400/15 p-2 text-emerald-300"><Zap size={20} /></div>
              <div>
                <p className="text-xs font-bold text-white">AI-assisted</p>
                <p className="text-[10px] text-blue-200/70">Safety intelligence</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative border-t border-white/10 bg-white/[0.03]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-4 px-5 py-5 text-xs font-semibold tracking-wide text-blue-100/70 sm:px-8 lg:justify-between lg:px-10">
            <span className="flex items-center gap-2"><ShieldCheck size={16} /> CAMPUS SAFETY</span>
            <span className="flex items-center gap-2"><BrainCircuit size={16} /> AI-ASSISTED ANALYSIS</span>
            <span className="flex items-center gap-2"><Camera size={16} /> SMART MONITORING</span>
            <span className="flex items-center gap-2"><BellRing size={16} /> CONNECTED RESPONSE</span>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 px-5 py-24 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-blue-700">
              One platform. Connected safety.
            </span>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              Everything your campus needs to respond smarter
            </h2>
            <p className="mt-5 leading-7 text-slate-500">
              A unified system designed to simplify reporting, support faster
              coordination and improve visibility across campus safety operations.
            </p>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="group rounded-3xl border border-slate-200 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/5"
                >
                  <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${feature.bg} ${feature.color} transition group-hover:scale-105`}>
                    <Icon size={27} />
                  </div>
                  <h3 className="mt-6 text-lg font-extrabold text-slate-950">{feature.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-500">{feature.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 bg-slate-50 px-5 py-24 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-blue-700">
              Simple. Connected. Organized.
            </span>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              From incident to resolution
            </h2>
            <p className="mt-4 leading-7 text-slate-500">
              CampusShield supports a clear process for reporting and handling campus incidents.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.number} className="relative rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-4xl font-black text-blue-100">{step.number}</span>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-950 text-white">
                      <Icon size={23} />
                    </div>
                  </div>
                  <h3 className="mt-7 text-xl font-extrabold text-slate-950">{step.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-500">{step.description}</p>
                  {index !== steps.length - 1 && (
                    <ArrowRight className="absolute -right-4 top-1/2 z-10 hidden text-blue-300 lg:block" size={25} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* About / institution */}
      <section id="about" className="scroll-mt-20 px-5 py-24 sm:px-8 lg:px-10">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-blue-700">
              About CampusShield
            </span>
            <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight text-slate-950 sm:text-4xl">
              Technology that supports a safer campus environment.
            </h2>
            <p className="mt-6 leading-8 text-slate-600">
              CampusShield is an AI-powered campus emergency and safety
              management system developed to bring incident reporting,
              intelligent assistance, camera monitoring and department
              coordination into one platform.
            </p>
            <p className="mt-4 leading-8 text-slate-600">
              It is designed for students, lecturers, departments and
              administrators to work together through a structured safety
              response process.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {["Students", "Lecturers", "Departments", "Administrators"].map((role) => (
                <span key={role} className="rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-950">
                  {role}
                </span>
              ))}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-950 via-[#102e60] to-cyan-900 p-8 text-white shadow-2xl sm:p-11">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/10" />
            <div className="absolute -bottom-24 -left-20 h-64 w-64 rounded-full border border-white/10" />
            <div className="relative">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
                <ShieldCheck size={35} />
              </div>
              <p className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-cyan-200">
                Proudhadevaraya Institute of Technology
              </p>
              <h3 className="mt-4 text-3xl font-black leading-tight sm:text-4xl">
                Safety is a shared responsibility.
              </h3>
              <p className="mt-5 max-w-md leading-7 text-blue-100/75">
                Empowering the campus community with a connected approach to
                emergency reporting, monitoring and response coordination.
              </p>
              <div className="mt-9 flex items-center gap-3 border-t border-white/15 pt-6">
                <div className="rounded-xl bg-cyan-300/15 p-3 text-cyan-200"><MapPin size={21} /></div>
                <div>
                  <p className="font-bold">CampusShield</p>
                  <p className="text-xs text-blue-100/65">Campus Emergency & Safety Management System</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-24 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-blue-950 px-7 py-14 text-center text-white sm:px-12 sm:py-16">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-cyan-300">
            <ShieldCheck size={30} />
          </div>
          <h2 className="mt-6 text-3xl font-black tracking-tight sm:text-4xl">
            Be part of a safer campus.
          </h2>
          <p className="mx-auto mt-4 max-w-xl leading-7 text-blue-100/70">
            Sign in to access your CampusShield account and connect with your campus safety system.
          </p>
          <Link
            to="/login"
            className="mt-8 inline-flex items-center gap-3 rounded-xl bg-cyan-400 px-7 py-4 font-extrabold text-blue-950 transition hover:-translate-y-1 hover:bg-cyan-300"
          >
            Sign in to CampusShield <ArrowRight size={19} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-950 px-5 py-10 text-white sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/10 p-2.5 text-cyan-300">
              <ShieldCheck size={24} />
            </div>
            <div>
              <p className="font-extrabold">CampusShield</p>
              <p className="text-xs text-slate-400">Campus Emergency & Safety Management</p>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            Developed for Proudhadevaraya Institute of Technology.
          </p>

          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} CampusShield
          </p>
        </div>
      </footer>
    </main>
  );
}
