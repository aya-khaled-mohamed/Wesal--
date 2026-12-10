"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MapPin, Newspaper, Search, Shield } from "lucide-react";
import type { Locale } from "@/lib/i18n";

export interface QenaAreaSummary {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  mapX?: number | null;
  mapY?: number | null;
  publishedCount: number;
  waitingCount: number;
  totalPublicInterest: number;
  villages?: Array<{ id: string; slug: string; nameAr: string; nameEn: string }>;
}

interface Props {
  areas: QenaAreaSummary[];
  locale: Locale;
  selectedSlug?: string;
  onSelectArea?: (slug: string) => void;
}

/**
 * Interactive Qena Governorate Map ("من قلب قنا")
 * Visualizes ONLY general district-level approved public-interest stories & published investigations.
 * Strictly NEVER plots private addresses or sensitive citizen coordinates.
 */
export function QenaInteractiveMap({ areas, locale, selectedSlug, onSelectArea }: Props) {
  const [activeSlug, setActiveSlug] = useState<string>(selectedSlug || "qena");
  const activeArea = areas.find((a) => a.slug === activeSlug) ?? areas[0];

  const handleSelect = (slug: string) => {
    setActiveSlug(slug);
    onSelectArea?.(slug);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12 items-stretch">
      {/* Interactive SVG Map of Qena Bend & 9 Official Centers */}
      <div className="lg:col-span-7 wesal-card relative overflow-hidden p-5 sm:p-6 bg-gradient-to-br from-[#FFFDF9] to-[#F3EDE0]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-wesal-petrol">
              {locale === "ar" ? "خريطة محافظة قنا التفاعلية" : "Interactive Qena Governorate Map"}
            </h3>
            <p className="text-xs text-wesal-charcoal-muted">
              {locale === "ar"
                ? "اضغط على أي مركز لاستعراض التحقيقات والقصص المعتمدة في نطاقه"
                : "Select any of Qena's 9 districts to explore approved stories"}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-wesal-petrol/10 px-3 py-1 text-[11px] font-semibold text-wesal-petrol">
            <Shield className="h-3.5 w-3.5" />
            {locale === "ar" ? "بيانات جغرافية عامة فقط لحماية الخصوصية" : "District-level only (privacy safe)"}
          </span>
        </div>

        <div className="relative aspect-[16/11] w-full rounded-2xl border border-wesal-gold/40 bg-[#F8F3E6] overflow-hidden">
          <svg
            viewBox="0 0 100 100"
            className="h-full w-full"
            role="img"
            aria-label={locale === "ar" ? "خريطة مراكز محافظة قنا ونهر النيل" : "Map of Qena Governorate districts and Nile River"}
          >
            {/* Subtle desert contour lines */}
            <defs>
              <linearGradient id="nileRiverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#087681" />
                <stop offset="55%" stopColor="#087F83" />
                <stop offset="100%" stopColor="#168B54" />
              </linearGradient>
              <radialGradient id="desertGlow" cx="50%" cy="50%" r="60%">
                <stop offset="0%" stopColor="#FFFDF9" />
                <stop offset="100%" stopColor="#EFE6D5" />
              </radialGradient>
            </defs>

            <rect width="100" height="100" fill="url(#desertGlow)" />

            {/* Stylized Qena Governorate Region Boundary */}
            <path
              d="M8 14 C20 6, 38 10, 52 22 C66 32, 82 40, 86 56 C89 72, 74 90, 58 94 C42 96, 30 84, 30 70 C30 56, 22 44, 14 34 C7 26, 5 18, 8 14 Z"
              fill="#F8F5ED"
              stroke="#C9A66B"
              strokeWidth="0.8"
              strokeDasharray="2 1.5"
            />

            {/* Cultivated Nile Valley Green Strip */}
            <path
              d="M12 12 C22 18, 28 24, 38 34 C48 44, 62 46, 60 56 C58 66, 54 74, 52 94"
              fill="none"
              stroke="#168B54"
              strokeOpacity="0.16"
              strokeWidth="12"
              strokeLinecap="round"
            />

            {/* Iconic Qena Bend of the Nile River */}
            <path
              d="M12 12 C22 18, 28 24, 38 34 C48 44, 62 46, 60 56 C58 66, 54 74, 52 94"
              fill="none"
              stroke="url(#nileRiverGrad)"
              strokeWidth="3.2"
              strokeLinecap="round"
            />

            {/* Nile label */}
            <text
              x="71"
              y="32"
              fontSize="3.2"
              fill="#087681"
              fillOpacity="0.65"
              fontWeight="700"
            >
              {locale === "ar" ? "نهر النيل — ثنية قنا" : "Qena Bend • Nile"}
            </text>

            {/* District Pins */}
            {areas.map((area) => {
              const cx = area.mapX ?? 50;
              const cy = area.mapY ?? 50;
              const isSelected = activeArea?.slug === area.slug;
              const hasActivity = area.totalPublicInterest > 0;

              return (
                <g
                  key={area.id}
                  className="cursor-pointer transition-transform"
                  onClick={() => handleSelect(area.slug)}
                >
                  {isSelected && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r="6.2"
                      fill="#F5A23A"
                      fillOpacity="0.28"
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? "3.6" : hasActivity ? "3" : "2.4"}
                    fill={
                      isSelected
                        ? "#F5A23A"
                        : hasActivity
                          ? "#087681"
                          : "#C9A66B"
                    }
                    stroke="#FFFDF9"
                    strokeWidth="0.9"
                  />
                  <text
                    x={cx}
                    y={area.slug === "el-waqf" || area.slug === "farshut" ? cy + 6.5 : cy - 4.8}
                    textAnchor="middle"
                    fontSize={isSelected ? "3.2" : "2.7"}
                    fontWeight={isSelected ? "800" : "700"}
                    fill={isSelected ? "#04424A" : "#253638"}
                    paintOrder="stroke"
                    stroke="#F8F5ED"
                    strokeWidth="1.2"
                  >
                    {locale === "ar" ? area.nameAr.replace("مركز ومدينة ", "").replace("مركز ", "") : area.nameEn.replace(" City & Center", "")}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Legend */}
        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-wesal-charcoal-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-wesal-orange" />
            {locale === "ar" ? "المركز المحدد" : "Selected District"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-wesal-petrol" />
            {locale === "ar" ? "مركز به قصص وتحقيقات نشطة" : "Active Stories & Investigations"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-wesal-gold" />
            {locale === "ar" ? "مراكز مغطاة بالمنصة" : "Covered Qena Districts"}
          </span>
        </div>
      </div>

      {/* Selected District Details + Quick District Switcher */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        {activeArea && (
          <div className="wesal-card p-6 border-wesal-petrol/25 bg-gradient-to-b from-white to-wesal-ivory-card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-wesal-gold-dark">
                  <MapPin className="h-3.5 w-3.5" />
                  {locale === "ar" ? "محافظة قنا" : "Qena Governorate"}
                </span>
                <h3 className="mt-1 text-xl font-extrabold text-wesal-petrol">
                  {locale === "ar" ? activeArea.nameAr : activeArea.nameEn}
                </h3>
              </div>
              <span className="rounded-xl bg-wesal-petrol/10 px-3 py-1.5 text-sm font-extrabold text-wesal-petrol">
                {activeArea.totalPublicInterest}{" "}
                <span className="text-xs font-semibold">
                  {locale === "ar"
                    ? "قصة"
                    : activeArea.totalPublicInterest === 1
                      ? "story"
                      : "stories"}
                </span>
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-wesal-ivory p-3.5 border border-wesal-border">
                <div className="text-2xl font-extrabold text-wesal-palm">
                  {activeArea.publishedCount}
                </div>
                <div className="text-xs font-semibold text-wesal-charcoal-muted">
                  {locale === "ar" ? "تحقيق منشور" : "Published Reports"}
                </div>
              </div>
              <div className="rounded-xl bg-wesal-ivory p-3.5 border border-wesal-border">
                <div className="text-2xl font-extrabold text-wesal-orange-dark">
                  {activeArea.waitingCount}
                </div>
                <div className="text-xs font-semibold text-wesal-charcoal-muted">
                  {locale === "ar" ? "قصة تبحث عن صحفي" : "Active / Waiting"}
                </div>
              </div>
            </div>

            {activeArea.villages && activeArea.villages.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-bold text-wesal-charcoal-muted mb-2">
                  {locale === "ar" ? "أبرز القرى والمناطق التابعة:" : "Key Localities & Villages:"}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeArea.villages.map((v) => (
                    <span
                      key={v.id}
                      className="rounded-full border border-wesal-border bg-white px-2.5 py-0.5 text-xs text-wesal-charcoal"
                    >
                      {locale === "ar" ? v.nameAr : v.nameEn}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Link
                href={`/stories?area=${activeArea.slug}`}
                className="wesal-btn-primary text-xs py-2.5"
              >
                <Newspaper className="h-3.5 w-3.5" />
                <span>{locale === "ar" ? "تحقيقات المركز" : "Published Stories"}</span>
              </Link>
              <Link
                href={`/waiting-stories?area=${activeArea.slug}`}
                className="wesal-btn-outline text-xs py-2.5"
              >
                <Search className="h-3.5 w-3.5" />
                <span>{locale === "ar" ? "قصص تنتظر صحفياً" : "Waiting Leads"}</span>
              </Link>
            </div>
          </div>
        )}

        {/* All 9 Centers Quick Grid */}
        <div className="wesal-card p-4 flex-1">
          <p className="text-xs font-bold text-wesal-charcoal-muted mb-3">
            {locale === "ar" ? "مراكز محافظة قنا (9 مراكز):" : "All 9 Qena Governorate Districts:"}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {areas.map((area) => {
              const selected = activeArea?.slug === area.slug;
              return (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => handleSelect(area.slug)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-bold transition-all text-center ${
                    selected
                      ? "border-wesal-petrol bg-wesal-petrol text-white shadow-sm"
                      : "border-wesal-border bg-wesal-ivory hover:border-wesal-gold text-wesal-charcoal"
                  }`}
                >
                  <div className="truncate">
                    {locale === "ar"
                      ? area.nameAr.replace("مركز ومدينة ", "").replace("مركز ", "")
                      : area.nameEn.replace(" City & Center", "")}
                  </div>
                  <div
                    className={`mt-0.5 text-[10px] font-medium ${
                      selected ? "text-wesal-gold-light" : "text-wesal-charcoal-muted"
                    }`}
                  >
                    {area.totalPublicInterest}{" "}
                    {locale === "ar" ? "قصة" : area.totalPublicInterest === 1 ? "item" : "items"}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
