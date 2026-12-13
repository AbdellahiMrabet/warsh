import { useState, type FormEvent } from "react";
import { branchesApi, orientationApi } from "../lib/api";
import { useAsync, useSubmit } from "../lib/hooks";
import type { Candidate } from "../types";
import Section, { ErrorText, Hint, Ltr } from "./Section";

interface Props {
  candidate: Candidate;
  onChange: () => void;
}

export default function OrientationSection({ candidate, onChange }: Props) {
  const { busy, error, run } = useSubmit();
  const branches = useAsync(() => branchesApi.list(), []);
  const [chosenBranch, setChosenBranch] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  const orientation = candidate.orientation;
  // by default, the branch of the need the teacher was classified for
  const suggestedBranch = branches.data?.find((b) =>
    b.needs.some((n) => n.id === candidate.classification?.branch_need_id)
  );
  const branchId = chosenBranch || (suggestedBranch ? String(suggestedBranch.id) : "");
  const setBranchId = setChosenBranch;
  const branchName = (id: number) => branches.data?.find((b) => b.id === id)?.name ?? `#${id}`;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ok = await run(() =>
      orientationApi.create({
        candidate_id: candidate.id,
        branch_id: Number(branchId),
        decision_date: date,
      })
    );
    if (ok) onChange();
  }

  return (
    <Section title="التوجيه">
      {orientation ? (
        <p>
          تم توجيهه إلى <strong>{branchName(orientation.branch_id)}</strong> بتاريخ{" "}
          <Ltr>{orientation.decision_date}</Ltr>{" "}
          <button
            className="link danger"
            onClick={async () => (await run(() => orientationApi.remove(orientation.id))) && onChange()}
          >
            حذف
          </button>
        </p>
      ) : !candidate.classification ? (
        <Hint>متاح بعد تصنيف المترشح.</Hint>
      ) : (
        <form className="row" onSubmit={submit}>
          {candidate.teacher_choices.length > 0 && (
            <p className="hint">
              اختيارات الأستاذ:{" "}
              {candidate.teacher_choices
                .map((c) => `${c.preference_order}. ${branchName(c.branch_id)}`)
                .join(" | ")}
            </p>
          )}
          <label>
            الفرع
            <select required value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">اختر...</option>
              {branches.data?.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            تاريخ القرار
            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <button disabled={busy}>توجيه</button>
        </form>
      )}
      <ErrorText message={error} />
    </Section>
  );
}
