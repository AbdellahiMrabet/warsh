import { useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { useSubmit } from "../lib/hooks";
import { ErrorText } from "../components/Section";

export default function RegisterPage() {
  const { user, register } = useAuth();
  const { busy, error, run } = useSubmit();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [pending, setPending] = useState(false); // account created, waiting for approval

  if (user) return <Navigate to="/candidates" replace />;

  if (pending) {
    return (
      <div className="card auth-card column">
        <h2>تم إنشاء الحساب</h2>
        <p>سيتم تفعيل حسابك بعد موافقة المسؤول. يمكنك تسجيل الدخول بعد التفعيل.</p>
        <Link to="/login">العودة إلى تسجيل الدخول</Link>
      </div>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLocalError(null);
    if (password !== confirm) {
      setLocalError("كلمتا المرور غير متطابقتين");
      return;
    }
    let active = true;
    const ok = await run(async () => {
      active = await register({
        username: username.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
        password,
      });
    });
    // when the account is active at once, the session starts and this page redirects
    if (ok && !active) setPending(true);
  }

  return (
    <form className="card auth-card column" onSubmit={submit}>
      <h2>إنشاء حساب</h2>
      <label>
        اسم المستخدم
        <input
          className="ltr"
          required
          minLength={3}
          maxLength={50}
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
      </label>
      <label>
        البريد الإلكتروني
        <input
          className="ltr"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <label>
        رقم الهاتف (اختياري)
        <input className="ltr" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </label>
      <label>
        كلمة المرور (8 أحرف على الأقل)
        <input
          className="ltr"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <label>
        تأكيد كلمة المرور
        <input
          className="ltr"
          type="password"
          required
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </label>
      <ErrorText message={localError ?? error} />
      <button disabled={busy}>إنشاء الحساب</button>
      <p className="hint">
        لديك حساب؟ <Link to="/login">تسجيل الدخول</Link>
      </p>
    </form>
  );
}
