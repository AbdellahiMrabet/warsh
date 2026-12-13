import { useState, type FormEvent } from "react";
import { branchesApi, classificationApi, teacherChoicesApi } from "../lib/api";
import { useAsync, useSubmit } from "../lib/hooks";
import { sexLabels } from "../lib/labels";
import type { Candidate } from "../types";
import Section, { ErrorText, Hint, Ltr } from "./Section";

interface Props {
  candidate: Candidate;
  onChange: () => void;
}

export default function CriteriaSection({ candidate, onChange }: Props) {
  const { busy, error, run } = useSubmit();
  const branches = useAsync(() => branchesApi.list(), []);
  const [rank, setRank] = useState("");
  const [score, setScore] = useState("");
  const [needId, setNeedId] = useState("");
  const [branchId, setBranchId] = useState("");

  const cls = candidate.classification;
  const choices = candidate.teacher_choices;
  const nextOrder = (choices.at(-1)?.preference_order ?? 0) + 1;
  const branchName = (id: number) => branches.data?.find((b) => b.id === id)?.name ?? `#${id}`;
  const chosen = new Set(choices.map((c) => c.branch_id));

  // every branch need, with its branch, to build the classification choices
  const allNeeds = (branches.data ?? []).flatMap((b) => b.needs.map((n) => ({ ...n, branch: b.name })));
  const needLabel = (n: (typeof allNeeds)[number]) =>
    `${n.branch} - ${n.required_profile} (${n.seats} مقعد، ${n.sex ? sexLabels[n.sex] : "الجنسان"})`;
  const compatibleNeeds = allNeeds.filter((n) => !n.sex || n.sex === candidate.sex);
  const classifiedNeed = cls ? allNeeds.find((n) => n.id === cls.branch_need_id) : undefined;

  async function addClassification(e: FormEvent) {
    e.preventDefault();
    const ok = await run(() =>
      classificationApi.create({
        candidate_id: candidate.id,
        branch_need_id: Number(needId),
        rank: rank === "" ? null : Number(rank),
        score: score === "" ? null : Number(score),
      })
    );
    if (ok) {
      setRank("");
      setScore("");
      setNeedId("");
      onChange();
    }
  }

  async function addChoice(e: FormEvent) {
    e.preventDefault();
    const ok = await run(() =>
      teacherChoicesApi.create({
        candidate_id: candidate.id,
        branch_id: Number(branchId),
        preference_order: nextOrder,
      })
    );
    if (ok) {
      setBranchId("");
      onChange();
    }
  }

  if (!candidate.is_teacher) {
    return (
      <Section title="التصنيف واختيارات الأستاذ">
        <Hint>متاح بعد نجاح المترشح في الامتحان وإكماله الدورة التأهيلية (أي بعد أن يصبح أستاذاً).</Hint>
      </Section>
    );
  }

  return (
    <>
      <Section title="التصنيف">
        <p>
          الجنس: <span className="badge">{sexLabels[candidate.sex]}</span>
        </p>
        {cls ? (
          <div>
            <p>
              احتياج الفرع: <strong>{classifiedNeed ? needLabel(classifiedNeed) : `#${cls.branch_need_id}`}</strong>
            </p>
            <p>
              الترتيب: <strong>{cls.rank ?? "-"}</strong> &nbsp; النقطة:{" "}
              <strong>{cls.score != null ? <Ltr>{cls.score}</Ltr> : "-"}</strong>{" "}
              <button
                className="link danger"
                onClick={async () => (await run(() => classificationApi.remove(cls.id))) && onChange()}
              >
                حذف
              </button>
            </p>
          </div>
        ) : compatibleNeeds.length === 0 ? (
          <Hint>لا يوجد احتياج فرع مناسب لجنس هذا المترشح. أضف احتياجات الفروع أولاً من صفحة الفروع.</Hint>
        ) : (
          <form className="row" onSubmit={addClassification}>
            <label>
              احتياج الفرع
              <select required value={needId} onChange={(e) => setNeedId(e.target.value)}>
                <option value="">اختر احتياجاً...</option>
                {compatibleNeeds.map((n) => (
                  <option key={n.id} value={n.id}>
                    {needLabel(n)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              الترتيب
              <input className="ltr" type="number" min="1" value={rank} onChange={(e) => setRank(e.target.value)} />
            </label>
            <label>
              النقطة
              <input
                className="ltr"
                type="number"
                step="0.01"
                value={score}
                onChange={(e) => setScore(e.target.value)}
              />
            </label>
            <button disabled={busy}>حفظ</button>
          </form>
        )}
      </Section>

      <Section title="اختيارات الأستاذ (الفروع حسب ترتيب الأفضلية)">
        {choices.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>الاختيار</th>
                <th>الفرع</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {choices.map((c) => (
                <tr key={c.id}>
                  <td>{c.preference_order}</td>
                  <td>{branchName(c.branch_id)}</td>
                  <td>
                    <button
                      className="link danger"
                      onClick={async () => (await run(() => teacherChoicesApi.remove(c.id))) && onChange()}
                    >
                      حذف
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <form className="row" onSubmit={addChoice}>
          <label>
            الاختيار {nextOrder}
            <select required value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">اختر فرعاً...</option>
              {branches.data
                ?.filter((b) => !chosen.has(b.id))
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
            </select>
          </label>
          <button disabled={busy}>إضافة اختيار</button>
        </form>
      </Section>
      <ErrorText message={error} />
    </>
  );
}
