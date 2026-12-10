import { ar, type TranslationDict } from "./ar";
import { en } from "./en";

export type Locale = "ar" | "en";

export function getDictionary(locale: Locale): TranslationDict {
  return locale === "en" ? en : ar;
}

export function formatDateLocalized(
  date: string | Date | null | undefined,
  locale: Locale = "ar"
): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(d);
}
