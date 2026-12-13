import { useState, type FormEvent } from "react";
import { sexLabels, sexOptions } from "../lib/labels";
import type { CandidateInput, Sex } from "../types";
import { ErrorText } from "./Section";

export interface CandidateFormValues {
  name: string;
  national_id: string;
  date_of_birth: string;
  place_of_birth: string;
  sex: Sex | "";
  phone: string;
  highest_degree: string;
  degree_graduation_date: string;
  graduating_institution: string;
  is_institute_graduate: boolean;
  graduation_date: string;
  fields_of_study: string; // comma separated, only used when withFields is true
}

export const emptyValues: CandidateFormValues = {
  name: "",
  national_id: "",
  date_of_birth: "",
  place_of_birth: "",
  sex: "",
  phone: "",
  highest_degree: "",
  degree_graduation_date: "",
  graduating_institution: "",
  is_institute_graduate: false,
  graduation_date: "",
  fields_of_study: "",
};

const orNull = (v: string) => (v.trim() === "" ? null : v.trim());

export function toInput(v: CandidateFormValues): CandidateInput {
  return {
    name: v.name.trim(),
    national_id: v.national_id.trim(),
    date_of_birth: v.date_of_birth,
    place_of_birth: v.place_of_birth.trim(),
    sex: v.sex as Sex,
    phone: orNull(v.phone),
    highest_degree: orNull(v.highest_degree),
    degree_graduation_date: orNull(v.degree_graduation_date),
    graduating_institution: orNull(v.graduating_institution),
    is_institute_graduate: v.is_institute_graduate,
    graduation_date: v.is_institute_graduate ? orNull(v.graduation_date) : null,
  };
}

export function splitFields(text: string): string[] {
  const names = text
    .split(/[,،;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
  return [...new Set(names)];
}

interface Props {
  initial?: CandidateFormValues;
  submitLabel: string;
  withFields?: boolean; // show the "fields of study" input (creation only)
  resetOnSuccess?: boolean;
  busy: boolean;
  error: string | null;
  onSubmit: (values: CandidateFormValues) => Promise<boolean>;
  onCancel?: () => void;
}

export default function CandidateForm({
  initial = emptyValues,
  submitLabel,
  withFields = false,
  resetOnSuccess = false,
  busy,
  error,
  onSubmit,
  onCancel,
}: Props) {
  const [v, setV] = useState<CandidateFormValues>(initial);
  const set = <K extends keyof CandidateFormValues>(key: K, value: CandidateFormValues[K]) =>
    setV((prev) => ({ ...prev, [key]: value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ok = await onSubmit(v);
    if (ok && resetOnSuccess) setV(emptyValues);
  }

  return (
    <form className="column" onSubmit={submit}>
      <div className="grid">
        <label>
          الاسم الكامل
          <input required value={v.name} onChange={(e) => set("name", e.target.value)} />
        </label>
        <label>
          الرقم الوطني للتعريف
          <input
            className="ltr"
            required
            value={v.national_id}
            onChange={(e) => set("national_id", e.target.value)}
          />
        </label>
        <label>
          تاريخ الميلاد
          <input type="date" required value={v.date_of_birth} onChange={(e) => set("date_of_birth", e.target.value)} />
        </label>
        <label>
          مكان الميلاد
          <input required value={v.place_of_birth} onChange={(e) => set("place_of_birth", e.target.value)} />
        </label>
        <label>
          الجنس
          <select required value={v.sex} onChange={(e) => set("sex", e.target.value as Sex | "")}>
            <option value="">اختر...</option>
            {sexOptions.map((s) => (
              <option key={s} value={s}>
                {sexLabels[s]}
              </option>
            ))}
          </select>
        </label>
        <label>
          رقم الهاتف
          <input className="ltr" type="tel" value={v.phone} onChange={(e) => set("phone", e.target.value)} />
        </label>
        <label>
          أعلى شهادة متحصل عليها
          <input value={v.highest_degree} onChange={(e) => set("highest_degree", e.target.value)} />
        </label>
        <label>
          تاريخ التخرج
          <input
            type="date"
            value={v.degree_graduation_date}
            onChange={(e) => set("degree_graduation_date", e.target.value)}
          />
        </label>
        <label>
          مؤسسة التخرج
          <input
            value={v.graduating_institution}
            onChange={(e) => set("graduating_institution", e.target.value)}
          />
        </label>
        {withFields && (
          <label className="wide">
            التخصصات الدراسية (افصل بينها بفاصلة)
            <input value={v.fields_of_study} onChange={(e) => set("fields_of_study", e.target.value)} />
          </label>
        )}
      </div>

      <div className="row">
        <label className="check">
          <input
            type="checkbox"
            checked={v.is_institute_graduate}
            onChange={(e) => set("is_institute_graduate", e.target.checked)}
          />
          من خريجي المعهد
        </label>
        {v.is_institute_graduate && (
          <label>
            تاريخ التخرج من المعهد
            <input
              type="date"
              required
              value={v.graduation_date}
              onChange={(e) => set("graduation_date", e.target.value)}
            />
          </label>
        )}
      </div>

      <div className="row">
        <button disabled={busy}>{submitLabel}</button>
        {onCancel && (
          <button type="button" className="link" onClick={onCancel}>
            إلغاء
          </button>
        )}
      </div>
      <ErrorText message={error} />
    </form>
  );
}
