import { useState, type FormEvent } from "react";
import { candidatesApi, fieldsOfStudyApi } from "../lib/api";
import { useSubmit } from "../lib/hooks";
import { sexLabels } from "../lib/labels";
import type { Candidate } from "../types";
import CandidateForm, { toInput, type CandidateFormValues } from "./CandidateForm";
import Section, { ErrorText, Ltr } from "./Section";

interface Props {
  candidate: Candidate;
  onChange: () => void;
}

const show = (v: string | null) => (v ? <Ltr>{v}</Ltr> : "-");

export default function ProfileSection({ candidate, onChange }: Props) {
  const [editing, setEditing] = useState(false);
  const profile = useSubmit();
  const fields = useSubmit();
  const [newField, setNewField] = useState("");

  const initial: CandidateFormValues = {
    name: candidate.name,
    national_id: candidate.national_id,
    date_of_birth: candidate.date_of_birth,
    place_of_birth: candidate.place_of_birth,
    sex: candidate.sex,
    phone: candidate.phone ?? "",
    highest_degree: candidate.highest_degree ?? "",
    degree_graduation_date: candidate.degree_graduation_date ?? "",
    graduating_institution: candidate.graduating_institution ?? "",
    is_institute_graduate: candidate.is_institute_graduate,
    graduation_date: candidate.graduation_date ?? "",
    fields_of_study: "",
  };

  async function save(values: CandidateFormValues) {
    const ok = await profile.run(() => candidatesApi.update(candidate.id, toInput(values)));
    if (ok) {
      setEditing(false);
      onChange();
    }
    return ok;
  }

  async function addField(e: FormEvent) {
    e.preventDefault();
    const ok = await fields.run(() =>
      fieldsOfStudyApi.create({ candidate_id: candidate.id, name: newField.trim() })
    );
    if (ok) {
      setNewField("");
      onChange();
    }
  }

  async function removeField(id: number) {
    if (await fields.run(() => fieldsOfStudyApi.remove(id))) onChange();
  }

  return (
    <Section title="المعلومات الشخصية والأكاديمية">
      {editing ? (
        <CandidateForm
          initial={initial}
          submitLabel="حفظ"
          busy={profile.busy}
          error={profile.error}
          onSubmit={save}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <>
          <dl className="details">
            <div>
              <dt>الرقم الوطني للتعريف</dt>
              <dd>
                <Ltr>{candidate.national_id}</Ltr>
              </dd>
            </div>
            <div>
              <dt>تاريخ الميلاد</dt>
              <dd>
                <Ltr>{candidate.date_of_birth}</Ltr>
              </dd>
            </div>
            <div>
              <dt>مكان الميلاد</dt>
              <dd>{candidate.place_of_birth}</dd>
            </div>
            <div>
              <dt>الجنس</dt>
              <dd>{sexLabels[candidate.sex]}</dd>
            </div>
            <div>
              <dt>رقم الهاتف</dt>
              <dd>{show(candidate.phone)}</dd>
            </div>
            <div>
              <dt>أعلى شهادة متحصل عليها</dt>
              <dd>{candidate.highest_degree ?? "-"}</dd>
            </div>
            <div>
              <dt>تاريخ التخرج</dt>
              <dd>{show(candidate.degree_graduation_date)}</dd>
            </div>
            <div>
              <dt>مؤسسة التخرج</dt>
              <dd>{candidate.graduating_institution ?? "-"}</dd>
            </div>
            <div>
              <dt>من خريجي المعهد</dt>
              <dd>
                {candidate.is_institute_graduate ? (
                  <>
                    نعم (<Ltr>{candidate.graduation_date}</Ltr>)
                  </>
                ) : (
                  "لا"
                )}
              </dd>
            </div>
          </dl>
          <button className="link" onClick={() => setEditing(true)}>
            تعديل المعلومات
          </button>
        </>
      )}

      <h2 style={{ marginTop: 16 }}>التخصصات الدراسية</h2>
      <div className="chips">
        {candidate.fields_of_study.length === 0 && <span className="hint">لا يوجد تخصص مسجل.</span>}
        {candidate.fields_of_study.map((f) => (
          <span className="chip" key={f.id}>
            {f.name}
            <button type="button" aria-label={`حذف ${f.name}`} onClick={() => removeField(f.id)}>
              &times;
            </button>
          </span>
        ))}
      </div>
      <form className="row" onSubmit={addField}>
        <label>
          إضافة تخصص دراسي
          <input required value={newField} onChange={(e) => setNewField(e.target.value)} />
        </label>
        <button disabled={fields.busy}>إضافة</button>
      </form>
      <ErrorText message={fields.error} />
    </Section>
  );
}
