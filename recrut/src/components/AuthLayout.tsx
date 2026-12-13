import { Outlet } from "react-router-dom";

// Centered page used by the login and register screens
export default function AuthLayout() {
  return (
    <div className="auth-wrap">
      <h1 className="auth-title">نظام التوجيه</h1>
      <Outlet />
    </div>
  );
}
