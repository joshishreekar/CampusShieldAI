
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function PublicRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading CampusShield...
      </div>
    );
  }

  if (user) {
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
