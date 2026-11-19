
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";

import PublicRoute from "./components/PublicRoute";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import { WebSocketProvider } from "./context/WebSocketContext";
import Home from "./pages/Home";
function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <p className="font-medium text-slate-600">
          Loading CampusShield...
        </p>
      </div>
    );
  }

if (!user) {
  return <Home />;
}

  const rolePaths = {
    admin: "/admin",
    department: "/department",
    lecturer: "/lecturer",
    student: "/student",
  };

  return (
    <Navigate
      to={rolePaths[user.role] || "/login"}
      replace
    />
  );
}

function AppRoutes() {
  return (
    <Routes>

      <Route path="/" element={<HomeRedirect />} />

      {/* Public routes */}
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Admin dashboard */}
      <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
        <Route path="/admin" element={<Dashboard />} />
      </Route>

      {/* Department dashboard */}
      <Route element={<ProtectedRoute allowedRoles={["department"]} />}>
        <Route path="/department" element={<Dashboard />} />
      </Route>

      {/* Lecturer dashboard */}
      <Route element={<ProtectedRoute allowedRoles={["lecturer"]} />}>
        <Route path="/lecturer" element={<Dashboard />} />
      </Route>

      {/* Student dashboard */}
      <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
        <Route path="/student" element={<Dashboard />} />
      </Route>

      {/* Unknown routes */}
      <Route path="*" element={<HomeRedirect />} />

    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <WebSocketProvider>
          <AppRoutes />
        </WebSocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}