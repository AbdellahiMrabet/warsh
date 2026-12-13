import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { useSubmit } from "../lib/hooks";
import { ErrorText } from "../components/Section";

export default function LoginPage() {
  const { user, login } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/candidates";
  const { busy, error, run } = useSubmit();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  if (user) return <Navigate to={from} replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    await run(() => login(identifier.trim(), password));
  }

  return (
    <form className="card auth-card column" onSubmit={submit}>
      <h2>تسجيل الدخول</h2>
      <label>
        اسم المستخدم أو البريد الإلكتروني
        <input
          className="ltr"
          required
          autoFocus
          autoComplete="username"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
        />
      </label>
      <label>
        كلمة المرور
        <input
          className="ltr"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <ErrorText message={error} />
      <button disabled={busy}>دخول</button>
      <p className="hint">
        ليس لديك حساب؟ <Link to="/register">إنشاء حساب</Link>
      </p>
    </form>
  );
}
