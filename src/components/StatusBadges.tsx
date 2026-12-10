"use client";

import React from "react";
import {
  Compass,
  FileText,
  GraduationCap,
  HandHeart,
  HeartHandshake,
  HeartPulse,
  Landmark,
  Leaf,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import {
  PRIORITY_META,
  STORY_STATUS_META,
  VERIFICATION_STATUS_META,
} from "@/lib/constants";
import type { Locale } from "@/lib/i18n";

export function CategoryIcon({ name, className = "h-4 w-4" }: { name?: string; className?: string }) {
  switch (name) {
    case "HeartPulse":
      return <HeartPulse className={className} />;
    case "TrendingUp":
      return <TrendingUp className={className} />;
    case "Users":
      return <Users className={className} />;
    case "Landmark":
      return <Landmark className={className} />;
    case "GraduationCap":
      return <GraduationCap className={className} />;
    case "Trophy":
      return <Trophy className={className} />;
    case "Leaf":
      return <Leaf className={className} />;
    case "HeartHandshake":
      return <HeartHandshake className={className} />;
    case "Sparkles":
      return <Sparkles className={className} />;
    case "HandHeart":
      return <HandHeart className={className} />;
    case "Compass":
      return <Compass className={className} />;
    default:
      return <FileText className={className} />;
  }
}

export function StoryStatusBadge({ status, locale }: { status: string; locale: Locale }) {
  const meta = STORY_STATUS_META[status] ?? {
    ar: status,
    en: status,
    colorClass: "bg-stone-100 text-stone-700 border-stone-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.colorClass}`}
    >
      {locale === "ar" ? meta.ar : meta.en}
    </span>
  );
}

export function VerificationBadge({ status, locale }: { status: string; locale: Locale }) {
  const meta = VERIFICATION_STATUS_META[status] ?? {
    ar: status,
    en: status,
    colorClass: "bg-stone-100 text-stone-700 border-stone-200",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${meta.colorClass}`}
    >
      {status === "VERIFIED" && <ShieldCheck className="h-3.5 w-3.5 text-wesal-palm" />}
      <span>{locale === "ar" ? meta.ar : meta.en}</span>
    </span>
  );
}

export function PriorityBadge({ priority, locale }: { priority: string; locale: Locale }) {
  const meta = PRIORITY_META[priority] ?? PRIORITY_META.NORMAL;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.colorClass}`}
    >
      {locale === "ar" ? meta.ar : meta.en}
    </span>
  );
}
