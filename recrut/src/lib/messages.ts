// Arabic translations for the messages returned by the API (backend messages are in English)

const EXACT: Record<string, string> = {
  "A JSON object body is required": "يجب إرسال بيانات بصيغة JSON",
  "Operation violates a database constraint (duplicate record or record still in use)":
    "العملية مرفوضة: السجل مكرر أو ما زال مستعملاً في سجلات أخرى",
  "A candidate with this national ID number already exists":
    "يوجد مترشح بنفس الرقم الوطني للتعريف",
  "This candidate is exempt from the exam (graduated less than a year ago)":
    "هذا المترشح معفى من الامتحان (تخرج منذ أقل من سنة)",
  "This candidate has already passed the exam": "هذا المترشح نجح في الامتحان من قبل",
  "The candidate must pass the exam before enrolling in the course":
    "يجب أن ينجح المترشح في الامتحان قبل التسجيل في الدورة",
  "The candidate must pass the exam and complete the qualifying course (become a teacher) first":
    "يجب أن ينجح المترشح في الامتحان ويكمل الدورة التأهيلية (أي يصبح أستاذاً) أولاً",
  "The candidate must be classified before orientation": "يجب تصنيف المترشح قبل توجيهه",
  "Candidate not found": "المترشح غير موجود",
  "Branch need not found": "احتياج الفرع غير موجود",
  "The candidate's sex does not match the branch need": "جنس المترشح لا يطابق جنس احتياج الفرع",
  "Teacher not found": "الأستاذ غير موجود",
  "Date must be in the past": "يجب أن يكون التاريخ في الماضي",
  "graduation_date is required for institute graduates": "تاريخ التخرج من المعهد مطلوب لخريجي المعهد",
  "degree_graduation_date cannot be before date_of_birth":
    "تاريخ التخرج لا يمكن أن يسبق تاريخ الميلاد",
  "end_date must be on or after start_date": "تاريخ الانتهاء يجب ألا يسبق تاريخ البدء",
  "Missing data for required field.": "هذا الحقل مطلوب",
  "Field may not be null.": "هذا الحقل لا يقبل قيمة فارغة",
  "Not a valid date.": "تاريخ غير صالح",
  "Not a valid integer.": "عدد صحيح غير صالح",
  "Not a valid number.": "رقم غير صالح",
  "Not a valid boolean.": "قيمة غير صالحة",
  "Not a valid string.": "نص غير صالح",
  "Unknown field.": "حقل غير معروف",
  "Invalid username or password": "اسم المستخدم أو كلمة المرور غير صحيحة",
  "Your account is awaiting administrator approval": "حسابك في انتظار موافقة المسؤول",
  "Authentication required": "يجب تسجيل الدخول",
  "Session expired, please log in again": "انتهت الجلسة، يرجى تسجيل الدخول من جديد",
  "Invalid token": "جلسة غير صالحة، يرجى تسجيل الدخول من جديد",
  "Account disabled or not found": "الحساب معطّل أو غير موجود",
  "Administrator access required": "هذه العملية مخصصة للمسؤول فقط",
  "Username already taken": "اسم المستخدم مستعمل من قبل",
  "Email already registered": "البريد الإلكتروني مسجل من قبل",
  "Username or email already registered": "اسم المستخدم أو البريد الإلكتروني مسجل من قبل",
  "Password must be at least 8 characters": "كلمة المرور يجب ألا تقل عن 8 أحرف",
  "Invalid email address": "عنوان البريد الإلكتروني غير صالح",
  "Phone number is too long": "رقم الهاتف طويل جداً",
  "Username must be 3 to 50 characters (letters, digits, . _ -)":
    "اسم المستخدم من 3 إلى 50 حرفاً (أحرف وأرقام و . _ -)",
  "You cannot change your own role or deactivate your own account":
    "لا يمكنك تغيير صلاحياتك أو تعطيل حسابك",
  "Unknown user type": "نوع المستخدم غير معروف",
  "Invalid value for is_active": "قيمة غير صالحة لحالة الحساب",
  "Must be one of: male, female.": "يجب أن يكون ذكراً أو أنثى",
};

const PATTERNS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^Longer than maximum length (\d+)\.?$/, (m) => `الحد الأقصى للطول ${m[1]} حرفاً`],
  [/^Shorter than minimum length (\d+)\.?$/, (m) => `الحد الأدنى للطول ${m[1]}`],
  [/^Must be greater than or equal to (.+?)\.?$/, (m) => `يجب أن تكون القيمة ${m[1]} أو أكثر`],
  [/^Must be less than or equal to (.+?)\.?$/, (m) => `يجب أن تكون القيمة ${m[1]} أو أقل`],
  [/^\w+ not found$/, () => "العنصر المطلوب غير موجود"],
];

export const FIELD_LABELS: Record<string, string> = {
  name: "الاسم",
  national_id: "الرقم الوطني للتعريف",
  date_of_birth: "تاريخ الميلاد",
  username: "اسم المستخدم",
  email: "البريد الإلكتروني",
  password: "كلمة المرور",
  identifier: "اسم المستخدم أو البريد الإلكتروني",
  place_of_birth: "مكان الميلاد",
  sex: "الجنس",
  branch_need_id: "احتياج الفرع",
  phone: "رقم الهاتف",
  highest_degree: "أعلى شهادة",
  degree_graduation_date: "تاريخ التخرج",
  graduating_institution: "مؤسسة التخرج",
  is_institute_graduate: "خريج المعهد",
  graduation_date: "تاريخ التخرج من المعهد",
  attempt_number: "رقم المحاولة",
  exam_date: "تاريخ الامتحان",
  score: "النقطة",
  passed: "النتيجة",
  start_date: "تاريخ البدء",
  end_date: "تاريخ الانتهاء",
  self_assessment: "التقويم الشخصي",
  completed: "اكتمال الدورة",
  rank: "الترتيب",
  preference_order: "ترتيب الأفضلية",
  branch_id: "الفرع",
  candidate_id: "المترشح",
  required_profile: "الملف المطلوب",
  seats: "عدد المقاعد",
  decision_date: "تاريخ القرار",
};

export function translateMessage(message: string): string {
  if (EXACT[message]) return EXACT[message];
  for (const [pattern, build] of PATTERNS) {
    const m = message.match(pattern);
    if (m) return build(m);
  }
  return message;
}

export const NETWORK_ERROR = "تعذر الاتصال بالخادم";
export const GENERIC_ERROR = "حدث خطأ غير متوقع";
