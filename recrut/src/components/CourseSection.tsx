import { useState, type FormEvent } from "react";
import { courseApi } from "../lib/api";
import { useSubmit } from "../lib/hooks";
import { canEnrollInCourse } from "../lib/flow";
import type { Candidate } from "../types";
import Section, { ErrorText, Hint, Ltr } from "./Section";

interface Props {
  candidate: Candidate;
  onChange: () => void;
}

export default function CourseSection({ candidate, onChange }: Props) {
  const { busy, error, run } = useSubmit();
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [assessment, setAssessment] = useState("");
  const course = candidate.course_enrollment;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ok = await run(() =>
      courseApi.create({
        candidate_id: candidate.id,
        start_date: start,
        end_date: end || null,
        self_assessment: assessment || null,
        completed: false,
      })
    );
    if (ok) {
      setStart("");
      setEnd("");
      setAssessment("");
      onChange();
    }
  }

  async function markCompleted() {
    if (!course) return;
    const today = new Date().toISOString().slice(0, 10);
    const ok = await run(() =>
      courseApi.update(course.id, { completed: true, end_date: course.end_date ?? today })
    );
    if (ok) onChange();
  }

  async function remove() {
    if (course && (await run(() => courseApi.remove(course.id)))) onChange();
  }

  return (
    <Section title="الدورة التأهيلية والتقويم الشخصي">
      {course ? (
        <div>
          <p>
            <strong>البداية:</strong> <Ltr>{course.start_date}</Ltr> &nbsp; <strong>النهاية:</strong>{" "}
            {course.end_date ? <Ltr>{course.end_date}</Ltr> : "جارية"} &nbsp;
            <span className={`badge ${course.completed ? "ok" : ""}`}>
              {course.completed ? "مكتملة" : "قيد التنفيذ"}
            </span>
          </p>
          {course.self_assessment && <p>{course.self_assessment}</p>}
          {!course.completed && (
            <button disabled={busy} onClick={markCompleted}>
              تأكيد إكمال الدورة
            </button>
          )}{" "}
          <button className="link danger" onClick={remove}>
            حذف التسجيل
          </button>
          {course.completed && candidate.is_teacher && (
            <Hint>نجح المترشح في الامتحان وأكمل الدورة: أصبح أستاذاً.</Hint>
          )}
        </div>
      ) : !canEnrollInCourse(candidate) ? (
        <Hint>يجب أن ينجح المترشح في الامتحان قبل التسجيل في الدورة.</Hint>
      ) : (
        <form className="column" onSubmit={submit}>
          <div className="row">
            <label>
              تاريخ البدء
              <input type="date" required value={start} onChange={(e) => setStart(e.target.value)} />
            </label>
            <label>
              تاريخ الانتهاء
              <input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
            </label>
          </div>
          <label>
            التقويم الشخصي
            <textarea rows={3} value={assessment} onChange={(e) => setAssessment(e.target.value)} />
          </label>
          <div>
            <button disabled={busy}>تسجيل في الدورة</button>
          </div>
        </form>
      )}
      <ErrorText message={error} />
    </Section>
  );
}
