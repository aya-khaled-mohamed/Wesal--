"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Building2, MapPin, Newspaper, Search, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface JournalistCardItem {
  id: string;
  userId: string;
  fullName: string;
  mediaOrganization: string;
  professionalTitle: string;
  bio: string | null;
  yearsOfExperience: number;
  isAvailable: boolean;
  publishedCount: number;
  specialties: Array<{ id: string; slug: string; nameAr: string; nameEn: string }>;
  coverageAreas: Array<{ id: string; slug: string; nameAr: string; nameEn: string }>;
}

export default function JournalistsDirectoryPage() {
  const { locale } = useApp();
  const [journalists, setJournalists] = useState<JournalistCardItem[]>([]);
  const [categories, setCategories] = useState<Array<{ slug: string; nameAr: string; nameEn: string }>>([]);
  const [areas, setAreas] = useState<Array<{ slug: string; nameAr: string; nameEn: string }>>([]);

  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [area, setArea] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/meta")
      .then((r) => r.json())
      .then((d) => {
        setCategories(d.categories ?? []);
        setAreas(d.areas ?? []);
      })
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (category) params.set("category", category);
      if (area) params.set("area", area);
      const res = await fetch(`/api/journalists?${params.toString()}`);
      const data = await res.json();
      setJournalists(data.journalists ?? []);
    } finally {
      setLoading(false);
    }
  }, [q, category, area]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="wesal-container py-10 sm:py-14">
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-wesal-palm/10 border border-wesal-palm/30 px-3 py-1 text-xs font-bold text-wesal-palm-dark">
            <ShieldCheck className="h-3.5 w-3.5" />
            {locale === "ar" ? "صحفيون معتمدون وموثّقون إدارياً في قنا" : "Admin-Verified Qena Journalists"}
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-wesal-petrol-deep sm:text-4xl">
            {locale === "ar" ? "دليل الصحفيين الموثقين" : "Verified Journalist Directory"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-wesal-charcoal-muted">
            {locale === "ar"
              ? "تعرّف على شبكة الصحفيين المعتمدين لدى منصة وِصال في مراكز محافظة قنا وتخصصاتهم الصحفية وأعمالهم المنشورة."
              : "Explore our verified local journalists covering Qena Governorate's communities, specialties, and published WESAL reports."}
          </p>
        </div>

        <Link href="/journalists/register" className="wesal-btn-primary shrink-0">
          {locale === "ar" ? "انضم إلى دليل الصحفيين" : "Join the Directory"}
        </Link>
      </div>

      {/* Filters */}
      <div className="mb-8 wesal-card p-4 grid gap-3 sm:grid-cols-12">
        <div className="relative sm:col-span-5">
          <Search className="pointer-events-none absolute top-3 start-3.5 h-4 w-4 text-wesal-charcoal-muted" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={locale === "ar" ? "ابحث باسم الصحفي أو المؤسسة الإعلامية..." : "Search by name or organization..."}
            className="wesal-input ps-10"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="wesal-input sm:col-span-4">
          <option value="">{locale === "ar" ? "جميع التخصصات" : "All Specialties"}</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>{locale === "ar" ? c.nameAr : c.nameEn}</option>
          ))}
        </select>
        <select value={area} onChange={(e) => setArea(e.target.value)} className="wesal-input sm:col-span-3">
          <option value="">{locale === "ar" ? "جميع مراكز قنا" : "All Qena Districts"}</option>
          {areas.map((a) => (
            <option key={a.slug} value={a.slug}>{locale === "ar" ? a.nameAr : a.nameEn}</option>
          ))}
        </select>
      </div>

      {/* Directory Grid */}
      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="wesal-card h-64 animate-pulse bg-wesal-ivory-warm" />
          ))}
        </div>
      ) : journalists.length === 0 ? (
        <div className="wesal-card p-12 text-center text-sm text-wesal-charcoal-muted">
          {locale === "ar" ? "لا يوجد صحفيون مطابقون لخيارات البحث." : "No verified journalists match your search."}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {journalists.map((j) => (
            <Link
              key={j.id}
              href={`/journalists/${j.id}`}
              className="group wesal-card-hover flex flex-col justify-between p-6"
            >
              <div>
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-nile-gradient font-display text-xl font-extrabold text-white shadow">
                    {j.fullName.replace(/^أ\.\s*/, "").slice(0, 1)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="truncate font-display text-base font-extrabold text-wesal-petrol-deep group-hover:text-wesal-petrol">
                        {j.fullName}
                      </h2>
                      <ShieldCheck className="h-4 w-4 shrink-0 text-wesal-palm" />
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-wesal-charcoal">
                      {j.professionalTitle}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-wesal-charcoal-muted">
                      <Building2 className="h-3.5 w-3.5 text-wesal-gold-dark" />
                      {j.mediaOrganization}
                    </p>
                  </div>
                </div>

                {j.bio && (
                  <p className="mt-4 line-clamp-3 text-xs leading-relaxed text-wesal-charcoal-muted">
                    {j.bio}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {j.specialties.slice(0, 3).map((s) => (
                    <span
                      key={s.id}
                      className="rounded-full bg-wesal-petrol/10 px-2.5 py-0.5 text-[11px] font-bold text-wesal-petrol"
                    >
                      {locale === "ar" ? s.nameAr : s.nameEn}
                    </span>
                  ))}
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {j.coverageAreas.slice(0, 4).map((a) => (
                    <span
                      key={a.id}
                      className="inline-flex items-center gap-1 rounded-full bg-wesal-ivory-warm px-2 py-0.5 text-[11px] text-wesal-charcoal"
                    >
                      <MapPin className="h-3 w-3 text-wesal-gold-dark" />
                      {locale === "ar" ? a.nameAr.replace("مركز ومدينة ", "").replace("مركز ", "") : a.nameEn}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-wesal-border/70 pt-3 text-xs">
                <span className="inline-flex items-center gap-1 font-bold text-wesal-petrol">
                  <Newspaper className="h-3.5 w-3.5" />
                  {j.publishedCount} {locale === "ar" ? "تحقيق منشور" : "published"}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    j.isAvailable
                      ? "bg-wesal-palm/15 text-wesal-palm-dark"
                      : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {j.isAvailable
                    ? locale === "ar"
                      ? "متاح للتحقيقات"
                      : "Available"
                    : locale === "ar"
                      ? "مشغول حالياً"
                      : "Busy"}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
