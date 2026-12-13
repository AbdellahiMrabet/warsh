import { Link } from "react-router-dom";
import { teachersApi } from "../lib/api";
import { useAsync } from "../lib/hooks";
import { stageLabels, stageOf } from "../lib/flow";
import { ErrorText } from "../components/Section";

// الأساتذة = المترشحون الذين نجحوا في مسابقة الاكتتاب (أو معفون منها)
// وأكملوا الدورة التأهيلية.
export default function TeachersPage() {
  const { data, loading, error } = useAsync(() => teachersApi.list(), []);

  return (
    <>
      <h1>الأساتذة</h1>
      <p className="hint">
        المترشحون الذين نجحوا في مسابقة الاكتتاب وأكملوا الدورة التأهيلية. افتح ملف أحدهم لتسجيل التصنيف
        والاختيارات والتوجيه.
      </p>

      {loading && <p>جارٍ التحميل...</p>}
      <ErrorText message={error} />
      {data && (
        <table className="card">
          <thead>
            <tr>
              <th>الاسم</th>
              <th>الترتيب</th>
              <th>عدد الاختيارات</th>
              <th>المرحلة</th>
            </tr>
          </thead>
          <tbody>
            {data.map((t) => (
              <tr key={t.id}>
                <td>
                  <Link to={`/candidates/${t.id}`}>{t.name}</Link>
                </td>
                <td>{t.classification?.rank ?? "-"}</td>
                <td>{t.teacher_choices.length}</td>
                <td>
                  <span className="badge">{stageLabels[stageOf(t)]}</span>
                </td>
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td colSpan={4}>لا يوجد أساتذة بعد: لم يكمل أي مترشح الدورة.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </>
  );
}
