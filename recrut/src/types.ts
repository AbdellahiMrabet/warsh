// Types mirror the marshmallow schemas in models.py (snake_case, dates as YYYY-MM-DD)

export type Sex = "male" | "female";

export interface ExamAttempt {
  id: number;
  candidate_id: number;
  attempt_number: number;
  exam_date: string;
  score: number | null;
  passed: boolean;
}

export interface CourseEnrollment {
  id: number;
  candidate_id: number;
  start_date: string;
  end_date: string | null;
  self_assessment: string | null;
  completed: boolean;
}

export interface Classification {
  id: number;
  candidate_id: number;
  branch_need_id: number; // the branch need the teacher is classified for
  rank: number | null;
  score: number | null;
  sex: Sex; // read-only: the candidate's sex
}

// A teacher's wish: a branch with an order of preference (1 = first choice)
export interface TeacherChoice {
  id: number;
  candidate_id: number;
  branch_id: number;
  preference_order: number;
}

export interface Orientation {
  id: number;
  candidate_id: number;
  branch_id: number;
  decision_date: string;
}

// A "teacher" is a candidate who passed the recruitment exam (or is exempt)
// and completed the qualifying course; there is no separate teacher record.
export interface FieldOfStudy {
  id: number;
  candidate_id: number;
  name: string;
}

export interface Candidate {
  id: number;
  name: string;
  national_id: string; // National Number of Identification (NNI)
  date_of_birth: string;
  place_of_birth: string;
  sex: Sex;
  phone: string | null;
  highest_degree: string | null;
  degree_graduation_date: string | null; // when the highest degree was obtained
  graduating_institution: string | null;
  is_institute_graduate: boolean;
  graduation_date: string | null; // graduation date from the institute
  fields_of_study: Omit<FieldOfStudy, "candidate_id">[];
  requires_exam: boolean; // read-only, computed by the API
  is_teacher: boolean; // read-only, computed by the API
  // nested objects come without candidate_id (excluded in CandidateSchema)
  exam_attempts: Omit<ExamAttempt, "candidate_id">[];
  course_enrollment: Omit<CourseEnrollment, "candidate_id"> | null;
  classification: Omit<Classification, "candidate_id"> | null;
  teacher_choices: Omit<TeacherChoice, "candidate_id">[];
  orientation: Omit<Orientation, "candidate_id"> | null;
}

export interface BranchNeed {
  id: number;
  branch_id: number;
  required_profile: string;
  seats: number;
  sex: Sex | null; // null = either sex
}

export interface Branch {
  id: number;
  name: string;
  needs: Omit<BranchNeed, "branch_id">[];
}

// Payloads sent to the API
export interface CandidateInput {
  name: string;
  national_id: string;
  date_of_birth: string;
  place_of_birth: string;
  sex: Sex;
  phone: string | null;
  highest_degree: string | null;
  degree_graduation_date: string | null;
  graduating_institution: string | null;
  is_institute_graduate: boolean;
  graduation_date: string | null;
}
export type FieldOfStudyInput = Omit<FieldOfStudy, "id">;
export type ExamAttemptInput = Omit<ExamAttempt, "id">;
export type CourseEnrollmentInput = Omit<CourseEnrollment, "id">;
export type ClassificationInput = Omit<Classification, "id" | "sex">;
export type TeacherChoiceInput = Omit<TeacherChoice, "id">;
export type OrientationInput = Omit<Orientation, "id">;
export type BranchNeedInput = Omit<BranchNeed, "id">;
export interface NameInput {
  name: string;
}

// ---- accounts ----
export type UserRole = "admin" | "staff";

export interface User {
  id: number;
  public_id: string;
  username: string;
  email: string;
  phone: string | null;
  is_active: boolean;
  usertype: UserRole;
  usertype_id: number;
  created_at: string;
}

export interface LoginInput {
  identifier: string; // username or email
  password: string;
}

export interface RegisterInput {
  username: string;
  email: string;
  phone: string | null;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  user: User;
}

export interface RegisterResponse {
  user: User;
  active: boolean; // false: the account waits for an administrator's approval
  access_token?: string; // only when the account is active at once (first account)
}

export interface UserUpdate {
  is_active?: boolean;
  usertype?: UserRole;
}
