// ============================================================================
// WESAL | وِصال — Domain Constants, Enums & Status Labels
// ============================================================================

export const USER_ROLES = ["CITIZEN", "JOURNALIST", "MODERATOR", "ADMIN"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ["ACTIVE", "SUSPENDED", "DELETED"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const VERIFICATION_STATUSES = [
  "PENDING",
  "UNDER_REVIEW",
  "VERIFIED",
  "REJECTED",
  "SUSPENDED",
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const STORY_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "NEEDS_INFO",
  "APPROVED_FOR_DISCOVERY",
  "ASSIGNED",
  "IN_INVESTIGATION",
  "PUBLISHED",
  "REJECTED",
  "WITHDRAWN",
] as const;
export type StoryStatus = (typeof STORY_STATUSES)[number];

export const STORY_PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"] as const;
export type StoryPriority = (typeof STORY_PRIORITIES)[number];

export const CONTACT_REQUEST_STATUSES = [
  "PENDING",
  "ACCEPTED",
  "DECLINED",
  "CANCELLED",
] as const;
export type ContactRequestStatus = (typeof CONTACT_REQUEST_STATUSES)[number];

export const ARTICLE_STATUSES = [
  "DRAFT",
  "UNDER_REVIEW",
  "PUBLISHED",
  "ARCHIVED",
] as const;
export type ArticleStatus = (typeof ARTICLE_STATUSES)[number];

export const DOCUMENT_TYPES = [
  "SYNDICATE_CARD",
  "PRESS_ID",
  "INSTITUTION_LETTER",
  "GOVERNORATE_CERT",
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
]);

export const STORY_STATUS_META: Record<
  string,
  { ar: string; en: string; colorClass: string; stepIndex: number }
> = {
  DRAFT: {
    ar: "مسودة",
    en: "Draft",
    colorClass: "bg-stone-100 text-stone-700 border-stone-200",
    stepIndex: 0,
  },
  SUBMITTED: {
    ar: "تم الإرسال",
    en: "Submitted",
    colorClass: "bg-sky-50 text-sky-800 border-sky-200",
    stepIndex: 1,
  },
  UNDER_REVIEW: {
    ar: "قيد مراجعة فريق وصال",
    en: "Under Editorial Review",
    colorClass: "bg-amber-50 text-amber-800 border-amber-200",
    stepIndex: 2,
  },
  NEEDS_INFO: {
    ar: "بحاجة لمعلومات إضافية",
    en: "Additional Info Requested",
    colorClass: "bg-orange-50 text-orange-800 border-orange-200",
    stepIndex: 2,
  },
  APPROVED_FOR_DISCOVERY: {
    ar: "تبحث عن صحفي",
    en: "Waiting for a Journalist",
    colorClass: "bg-teal-50 text-wesal-petrol border-teal-200",
    stepIndex: 3,
  },
  ASSIGNED: {
    ar: "تم إسنادها لصحفي",
    en: "Assigned to Journalist",
    colorClass: "bg-cyan-50 text-cyan-800 border-cyan-200",
    stepIndex: 4,
  },
  IN_INVESTIGATION: {
    ar: "قيد التحقيق الصحفي",
    en: "In Investigation",
    colorClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    stepIndex: 5,
  },
  PUBLISHED: {
    ar: "نُشرت في وصال",
    en: "Published on WESAL",
    colorClass: "bg-wesal-palm/15 text-wesal-palm-dark border-wesal-palm/30",
    stepIndex: 6,
  },
  REJECTED: {
    ar: "غير مقبولة للنشر",
    en: "Declined",
    colorClass: "bg-red-50 text-red-700 border-red-200",
    stepIndex: -1,
  },
  WITHDRAWN: {
    ar: "مسحوبة من صاحب القصة",
    en: "Withdrawn",
    colorClass: "bg-stone-100 text-stone-600 border-stone-200",
    stepIndex: -1,
  },
};

export const VERIFICATION_STATUS_META: Record<
  string,
  { ar: string; en: string; colorClass: string }
> = {
  PENDING: {
    ar: "بانتظار التوثيق",
    en: "Pending Verification",
    colorClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  UNDER_REVIEW: {
    ar: "قيد فحص الأوراق",
    en: "Under Review",
    colorClass: "bg-sky-50 text-sky-800 border-sky-200",
  },
  VERIFIED: {
    ar: "صحفي موثّق",
    en: "Verified Journalist",
    colorClass: "bg-wesal-palm/15 text-wesal-palm-dark border-wesal-palm/30",
  },
  REJECTED: {
    ar: "مرفوض التوثيق",
    en: "Verification Rejected",
    colorClass: "bg-red-50 text-red-700 border-red-200",
  },
  SUSPENDED: {
    ar: "موقوف مؤقتاً",
    en: "Suspended",
    colorClass: "bg-red-100 text-red-800 border-red-300",
  },
};

export const PRIORITY_META: Record<
  string,
  { ar: string; en: string; colorClass: string }
> = {
  LOW: {
    ar: "منخفضة",
    en: "Low",
    colorClass: "bg-stone-100 text-stone-700 border-stone-200",
  },
  NORMAL: {
    ar: "عادية",
    en: "Normal",
    colorClass: "bg-teal-50 text-wesal-petrol border-teal-200",
  },
  HIGH: {
    ar: "مهمة",
    en: "High Priority",
    colorClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  URGENT: {
    ar: "عاجلة",
    en: "Urgent",
    colorClass: "bg-orange-100 text-orange-900 border-orange-300",
  },
};
