import { Link } from "react-router-dom";
import { candidatesApi, fieldsOfStudyApi } from "../lib/api";
import { useAsync, useSubmit } from "../lib/hooks";
import { stageLabels, stageOf } from "../lib/flow";
import { sexLabels } from "../lib/labels";
import CandidateForm, { splitFields, toInput, type CandidateFormValues } from "../components/CandidateForm";
import Section, { ErrorText, Ltr } from "../components/Section";

export default function CandidatesPage() {
  const { data, loading, error, reload } = useAsync(() => candidatesApi.list(), []);
  const { busy, error: formError, run } = useSubmit();
  const remover = useSubmit();

  async function create(values: CandidateFormValues): Promise<boolean> {
    const ok = await run(async () => {
      const candidate = await candidatesApi.create(toInput(values));
      for (const name of splitFields(values.fields_of_study)) {
        await fieldsOfStudyApi.create({ candidate_id: candidate.id, name });
      }
    });
    reload();
    return ok;
  }

  async function remove(id: number) {
    if (!confirm("حذف هذا المترشح وجميع السجلات المرتبطة به؟")) return;
    if (await remover.run(() => candidatesApi.remove(id))) reload();
  }

  return (
    <>
      <h1>المترشحون</h1>

      <Section title="إضافة مترشح">
        <CandidateForm
          submitLabel="إضافة مترشح"
          withFields
          resetOnSuccess
          busy={busy}
          error={formError}
          onSubmit={create}
        />
      </Section>

      {loading && <p>جارٍ التحميل...</p>}
      <ErrorText message={error} />
      <ErrorText message={remover.error} />
      {data && (
        <table className="card">
          <thead>
            <tr>
              <th>الاسم</th>
              <th>الرقم الوطني</th>
              <th>الجنس</th>
              <th>الهاتف</th>
              <th>الامتحان مطلوب</th>
              <th>المرحلة</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link to={`/candidates/${c.id}`}>{c.name}</Link>
                </td>
                <td>
                  <Ltr>{c.national_id}</Ltr>
                </td>
                <td>{sexLabels[c.sex]}</td>
                <td>{c.phone ? <Ltr>{c.phone}</Ltr> : "-"}</td>
                <td>{c.requires_exam ? "نعم" : "لا"}</td>
                <td>
                  <span className="badge">{stageLabels[stageOf(c)]}</span>
                </td>
                <td>
                  <button className="link danger" onClick={() => remove(c.id)}>
                    حذف
                  </button>
                </td>
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td colSpan={7}>لا يوجد مترشحون بعد.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </>
  );
}
