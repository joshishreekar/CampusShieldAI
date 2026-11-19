
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-900" />
          <p className="mt-4 text-sm font-medium text-slate-600">
            Verifying your CampusShield session...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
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

  return <Outlet />;
}
