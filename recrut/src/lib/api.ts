import type {
  AuthResponse,
  Branch,
  BranchNeed,
  BranchNeedInput,
  Candidate,
  CandidateInput,
  Classification,
  ClassificationInput,
  CourseEnrollment,
  CourseEnrollmentInput,
  ExamAttempt,
  FieldOfStudy,
  FieldOfStudyInput,
  LoginInput,
  ExamAttemptInput,
  NameInput,
  Orientation,
  OrientationInput,
  RegisterInput,
  RegisterResponse,
  TeacherChoice,
  TeacherChoiceInput,
  User,
  UserUpdate,
} from "../types";
import { FIELD_LABELS, GENERIC_ERROR, NETWORK_ERROR, translateMessage } from "./messages";

const BASE: string = import.meta.env.VITE_API_URL || "/api";

// ---- login token (kept in the browser so the session survives a page reload) ----
const TOKEN_KEY = "orientation_token";
export const AUTH_EXPIRED_EVENT = "auth:expired";
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Turns API errors ({message} or marshmallow's {field: ["msg"]}) into readable Arabic text
function messageFrom(body: unknown, fallback: string): string {
  if (body && typeof body === "object") {
    const b = body as Record<string, unknown>;
    if (typeof b.message === "string") return translateMessage(b.message);
    if (typeof b.error === "string") return translateMessage(b.error);
    const parts = Object.entries(b).map(([field, msgs]) => {
      const label = FIELD_LABELS[field] ?? "";
      const text = (Array.isArray(msgs) ? msgs : [msgs]).map((m) => translateMessage(String(m))).join("، ");
      return label ? `${label}: ${text}` : text;
    });
    if (parts.length) return parts.join(" | ");
  }
  return fallback;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  const token = getToken();
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...init,
    });
  } catch {
    throw new ApiError(0, NETWORK_ERROR);
  }
  if (res.status === 401 && token && !path.startsWith("/auth/login")) {
    // the session ended or the account was disabled: go back to the login page
    clearToken();
    window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
  }
  if (!res.ok) {
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      /* no JSON body */
    }
    throw new ApiError(res.status, messageFrom(body, GENERIC_ERROR));
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

function crud<T, C>(resource: string) {
  return {
    list: () => request<T[]>(resource),
    get: (id: number) => request<T>(`${resource}/${id}`),
    create: (data: C) => request<T>(resource, { method: "POST", body: JSON.stringify(data) }),
    update: (id: number, data: Partial<C>) =>
      request<T>(`${resource}/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    remove: (id: number) => request<void>(`${resource}/${id}`, { method: "DELETE" }),
  };
}

// Expected REST endpoints (to be implemented as Flask blueprints)
export const candidatesApi = crud<Candidate, CandidateInput>("/candidates");
export const fieldsOfStudyApi = crud<FieldOfStudy, FieldOfStudyInput>("/fields-of-study");
export const examAttemptsApi = crud<ExamAttempt, ExamAttemptInput>("/exam-attempts");
export const courseApi = crud<CourseEnrollment, CourseEnrollmentInput>("/course-enrollments");
export const classificationApi = crud<Classification, ClassificationInput>("/classifications");
// Teachers are candidates who passed the exam and completed the course (read-only)
export const teachersApi = {
  list: () => request<Candidate[]>("/teachers"),
};
export const teacherChoicesApi = crud<TeacherChoice, TeacherChoiceInput>("/teacher-choices");
export const branchesApi = crud<Branch, NameInput>("/branches");
export const branchNeedsApi = crud<BranchNeed, BranchNeedInput>("/branch-needs");
export const orientationApi = crud<Orientation, OrientationInput>("/orientations");

export const authApi = {
  login: (data: LoginInput) =>
    request<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify(data) }),
  register: (data: RegisterInput) =>
    request<RegisterResponse>("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  me: () => request<User>("/auth/me"),
};

// administrators only
export const usersApi = {
  list: () => request<User[]>("/users"),
  update: (id: number, data: UserUpdate) =>
    request<User>(`/users/${id}`, { method: "PUT", body: JSON.stringify(data) }),
};
