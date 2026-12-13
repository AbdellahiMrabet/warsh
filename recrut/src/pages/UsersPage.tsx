import { usersApi } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useAsync, useSubmit } from "../lib/hooks";
import { roleLabels } from "../lib/labels";
import { ErrorText, Ltr } from "../components/Section";
import type { User, UserRole } from "../types";

// Administrators approve new accounts and choose their role
export default function UsersPage() {
  const { user: me } = useAuth();
  const { data, loading, error, reload } = useAsync(() => usersApi.list(), []);
  const { busy, error: actionError, run } = useSubmit();

  async function update(user: User, changes: { is_active?: boolean; usertype?: UserRole }) {
    if (await run(() => usersApi.update(user.id, changes))) reload();
  }

  const pending = data?.filter((u) => !u.is_active).length ?? 0;

  return (
    <>
      <h1>المستخدمون</h1>
      {pending > 0 && <p className="hint">عدد الحسابات غير المفعّلة: {pending}</p>}

      {loading && <p>جارٍ التحميل...</p>}
      <ErrorText message={error} />
      <ErrorText message={actionError} />
      {data && (
        <table className="card">
          <thead>
            <tr>
              <th>اسم المستخدم</th>
              <th>البريد الإلكتروني</th>
              <th>الهاتف</th>
              <th>الصلاحية</th>
              <th>الحالة</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.map((u) => {
              const isMe = u.id === me?.id;
              return (
                <tr key={u.id}>
                  <td>
                    <Ltr>{u.username}</Ltr>
                  </td>
                  <td>
                    <Ltr>{u.email}</Ltr>
                  </td>
                  <td>{u.phone ? <Ltr>{u.phone}</Ltr> : "-"}</td>
                  <td>
                    <select
                      value={u.usertype}
                      disabled={busy || isMe}
                      onChange={(e) => update(u, { usertype: e.target.value as UserRole })}
                    >
                      {(Object.keys(roleLabels) as UserRole[]).map((r) => (
                        <option key={r} value={r}>
                          {roleLabels[r]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <span className={`badge ${u.is_active ? "ok" : "bad"}`}>
                      {u.is_active ? "مفعّل" : "غير مفعّل"}
                    </span>
                  </td>
                  <td>
                    {!isMe && (
                      <button
                        className={u.is_active ? "link danger" : "link"}
                        disabled={busy}
                        onClick={() => update(u, { is_active: !u.is_active })}
                      >
                        {u.is_active ? "تعطيل" : "تفعيل"}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}
