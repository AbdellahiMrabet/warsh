import type { Sex } from "../types";

export const sexLabels: Record<Sex, string> = {
  male: "ذكر",
  female: "أنثى",
};

export const sexOptions: Sex[] = ["male", "female"];

import type { UserRole } from "../types";

export const roleLabels: Record<UserRole, string> = {
  admin: "مسؤول",
  staff: "موظف",
};
