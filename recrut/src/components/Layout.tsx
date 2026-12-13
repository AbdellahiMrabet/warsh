import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { roleLabels } from "../lib/labels";

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app">
      <header className="topbar">
        <strong>نظام التوجيه</strong>
        <nav>
          <NavLink to="/candidates">المترشحون</NavLink>
          <NavLink to="/teachers">الأساتذة</NavLink>
          <NavLink to="/branches">الفروع</NavLink>
          {user?.usertype === "admin" && <NavLink to="/users">المستخدمون</NavLink>}
        </nav>
        {user && (
          <div className="userbox">
            <span>
              {user.username} <span className="badge">{roleLabels[user.usertype]}</span>
            </span>
            <button className="link" onClick={logout}>
              تسجيل الخروج
            </button>
          </div>
        )}
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
