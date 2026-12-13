import type { Candidate } from "../types";

// Business rules taken from the flowchart

export function hasPassedExam(c: Candidate): boolean {
  return c.exam_attempts.some((a) => a.passed);
}

// Candidate may enrol in the course if exempt from the exam or has passed it
export function canEnrollInCourse(c: Candidate): boolean {
  return !c.requires_exam || hasPassedExam(c);
}

export type Stage = "Exam" | "Awaiting course" | "In course" | "Teacher" | "Classified" | "Oriented";

export function stageOf(c: Candidate): Stage {
  if (c.orientation) return "Oriented";
  if (c.classification) return "Classified";
  if (c.is_teacher) return "Teacher";
  if (c.course_enrollment) return "In course";
  if (canEnrollInCourse(c)) return "Awaiting course";
  return "Exam";
}

export const stageLabels: Record<Stage, string> = {
  Exam: "الامتحان",
  "Awaiting course": "في انتظار الدورة",
  "In course": "في الدورة",
  Teacher: "أستاذ",
  Classified: "مصنَّف",
  Oriented: "موجَّه",
};
