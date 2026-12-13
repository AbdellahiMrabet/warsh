import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";

// Wrap routes that need a logged-in user (admin = only administrators)
export default function RequireAuth({ admin = false }: { admin?: boolean }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p className="center">جارٍ التحميل...</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (admin && user.usertype !== "admin") return <Navigate to="/candidates" replace />;
  return <Outlet />;
}
