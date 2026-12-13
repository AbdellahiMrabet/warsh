import { useState, type FormEvent } from "react";
import { branchesApi, branchNeedsApi } from "../lib/api";
import { useAsync, useSubmit } from "../lib/hooks";
import { ErrorText } from "../components/Section";
import { sexLabels, sexOptions } from "../lib/labels";
import type { Branch, Sex } from "../types";

function BranchCard({ branch, onChange }: { branch: Branch; onChange: () => void }) {
  const { busy, error, run } = useSubmit();
  const [profile, setProfile] = useState("");
  const [seats, setSeats] = useState("0");
  const [sex, setSex] = useState<Sex | "">("");

  async function addNeed(e: FormEvent) {
    e.preventDefault();
    const ok = await run(() =>
      branchNeedsApi.create({
        branch_id: branch.id,
        required_profile: profile,
        seats: Number(seats),
        sex: sex === "" ? null : sex,
      })
    );
    if (ok) {
      setProfile("");
      setSeats("0");
      setSex("");
      onChange();
    }
  }

  async function removeBranch() {
    if (!confirm(`حذف الفرع "${branch.name}" واحتياجاته؟`)) return;
    if (await run(() => branchesApi.remove(branch.id))) onChange();
  }

  return (
    <section className="card">
      <div className="between">
        <h2>{branch.name}</h2>
        <button className="link danger" onClick={removeBranch}>
          حذف الفرع
        </button>
      </div>

      {branch.needs.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>الملف المطلوب</th>
              <th>عدد المقاعد</th>
              <th>الجنس المطلوب</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {branch.needs.map((n) => (
              <tr key={n.id}>
                <td>{n.required_profile}</td>
                <td>{n.seats}</td>
                <td>{n.sex ? sexLabels[n.sex] : "الجنسان"}</td>
                <td>
                  <button
                    className="link danger"
                    onClick={async () => (await run(() => branchNeedsApi.remove(n.id))) && onChange()}
                  >
                    حذف
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <form className="row" onSubmit={addNeed}>
        <label>
          الملف المطلوب
          <input required value={profile} onChange={(e) => setProfile(e.target.value)} />
        </label>
        <label>
          المقاعد
          <input
            className="ltr"
            type="number"
            min="0"
            required
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
          />
        </label>
        <label>
          الجنس المطلوب
          <select value={sex} onChange={(e) => setSex(e.target.value as Sex | "")}>
            <option value="">الجنسان</option>
            {sexOptions.map((s) => (
              <option key={s} value={s}>
                {sexLabels[s]}
              </option>
            ))}
          </select>
        </label>
        <button disabled={busy}>إضافة احتياج</button>
      </form>
      <ErrorText message={error} />
    </section>
  );
}

export default function BranchesPage() {
  const { data, loading, error, reload } = useAsync(() => branchesApi.list(), []);
  const { busy, error: formError, run } = useSubmit();
  const [name, setName] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (await run(() => branchesApi.create({ name }))) {
      setName("");
      reload();
    }
  }

  return (
    <>
      <h1>الفروع</h1>
      <form className="card row" onSubmit={submit}>
        <label>
          اسم الفرع
          <input required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <button disabled={busy}>إضافة فرع</button>
      </form>
      <ErrorText message={formError} />

      {loading && <p>جارٍ التحميل...</p>}
      <ErrorText message={error} />
      {data?.map((b) => (
        <BranchCard key={b.id} branch={b} onChange={reload} />
      ))}
      {data?.length === 0 && <p>لا توجد فروع بعد.</p>}
    </>
  );
}
