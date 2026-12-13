import { Link, useParams } from "react-router-dom";
import { candidatesApi } from "../lib/api";
import { useAsync } from "../lib/hooks";
import { stageLabels, stageOf } from "../lib/flow";
import { ErrorText } from "../components/Section";
import ProfileSection from "../components/ProfileSection";
import ExamSection from "../components/ExamSection";
import CourseSection from "../components/CourseSection";
import CriteriaSection from "../components/CriteriaSection";
import OrientationSection from "../components/OrientationSection";

export default function CandidateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const candidateId = Number(id);
  const { data: candidate, loading, error, reload } = useAsync(
    () => candidatesApi.get(candidateId),
    [candidateId]
  );

  if (loading && !candidate) return <p>جارٍ التحميل...</p>;
  if (error) return <ErrorText message={error} />;
  if (!candidate) return <p>المترشح غير موجود.</p>;

  return (
    <>
      <Link className="back" to="/candidates">
        المترشحون &larr;
      </Link>
      <h1>{candidate.name}</h1>
      <p>
        <span className="badge">{stageLabels[stageOf(candidate)]}</span>{" "}
        {candidate.is_teacher && <span className="badge ok">أستاذ</span>}
      </p>

      <ProfileSection candidate={candidate} onChange={reload} />
      <ExamSection candidate={candidate} onChange={reload} />
      <CourseSection candidate={candidate} onChange={reload} />
      <CriteriaSection candidate={candidate} onChange={reload} />
      <OrientationSection candidate={candidate} onChange={reload} />
    </>
  );
}
