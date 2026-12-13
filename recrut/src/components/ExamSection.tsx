import { useState, type FormEvent } from "react";
import { examAttemptsApi } from "../lib/api";
import { useSubmit } from "../lib/hooks";
import { hasPassedExam } from "../lib/flow";
import type { Candidate } from "../types";
import Section, { ErrorText, Hint, Ltr } from "./Section";

interface Props {
  candidate: Candidate;
  onChange: () => void;
}

export default function ExamSection({ candidate, onChange }: Props) {
  const { busy, error, run } = useSubmit();
  const [examDate, setExamDate] = useState("");
  const [score, setScore] = useState("");
  const [passed, setPassed] = useState(false);

  const attempts = candidate.exam_attempts;
  const nextNumber = (attempts.at(-1)?.attempt_number ?? 0) + 1;
  const passedAlready = hasPassedExam(candidate);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ok = await run(() =>
      examAttemptsApi.create({
        candidate_id: candidate.id,
        attempt_number: nextNumber,
        exam_date: examDate,
        score: score === "" ? null : Number(score),
        passed,
      })
    );
    if (ok) {
      setExamDate("");
      setScore("");
      setPassed(false);
      onChange();
    }
  }

  async function remove(id: number) {
    if (await run(() => examAttemptsApi.remove(id))) onChange();
  }

  return (
    <Section title="الامتحان">
      {!candidate.requires_exam && <Hint>تخرج منذ أقل من سنة: معفى من الامتحان.</Hint>}

      {attempts.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>المحاولة</th>
              <th>التاريخ</th>
              <th>النقطة</th>
              <th>النتيجة</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {attempts.map((a) => (
              <tr key={a.id}>
                <td>{a.attempt_number}</td>
                <td>
                  <Ltr>{a.exam_date}</Ltr>
                </td>
                <td>{a.score ?? "-"}</td>
                <td>
                  <span className={`badge ${a.passed ? "ok" : "bad"}`}>{a.passed ? "ناجح" : "راسب"}</span>
                </td>
                <td>
                  <button className="link danger" onClick={() => remove(a.id)}>
                    حذف
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {candidate.requires_exam && !passedAlready && (
        <form className="row" onSubmit={submit}>
          <label>
            تاريخ المحاولة {nextNumber}
            <input type="date" required value={examDate} onChange={(e) => setExamDate(e.target.value)} />
          </label>
          <label>
            النقطة
            <input
              className="ltr"
              type="number"
              step="0.01"
              min="0"
              value={score}
              onChange={(e) => setScore(e.target.value)}
            />
          </label>
          <label className="check">
            <input type="checkbox" checked={passed} onChange={(e) => setPassed(e.target.checked)} />
            ناجح
          </label>
          <button disabled={busy}>إضافة محاولة</button>
        </form>
      )}
      {passedAlready && <Hint>نجح في الامتحان: يمكنه الانتقال إلى الدورة.</Hint>}
      <ErrorText message={error} />
    </Section>
  );
}
