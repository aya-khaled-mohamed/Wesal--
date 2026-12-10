"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bookmark,
  BookmarkCheck,
  Lock,
  MapPin,
  Search,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { CategoryIcon, PriorityBadge } from "@/components/StatusBadges";
import { formatDateLocalized } from "@/lib/i18n";

interface WaitingStoryItem {
  id: string;
  trackingCode: string;
  title: string;
  summary: string;
  priority: string;
  isConfidential: boolean;
  submittedAt: string;
  category: { slug: string; nameAr: string; nameEn: string; iconName: string };
  area: { slug: string; nameAr: string; nameEn: string };
  isSaved: boolean;
  matchScore: number | null;
}

function WaitingStoriesContent() {
  const { locale, user, notify } = useApp();
  const searchParams = useSearchParams();

  const [stories, setStories] = useState<WaitingStoryItem[]>([]);
  const [categories, setCategories] = useState<Array<{ slug: string; nameAr: string; nameEn: string }>>([]);
  const [areas, setAreas] = useState<Array<{ slug: string; nameAr: string; nameEn: string }>>([]);

  const [q, setQ] = useState("");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [area, setArea] = useState(searchParams.get("area") || "");
  const [priority, setPriority] = useState("");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);

  const isVerifiedJournalist =
    user?.role === "JOURNALIST" && user.journalistProfile?.verificationStatus === "VERIFIED";

  useEffect(() => {
    fetch("/api/meta")
      .then((r) => r.json())
      .then((d) => {
        setCategories(d.categories ?? []);
        setAreas(d.areas ?? []);
      })
      .catch(() => {});
  }, []);

  const loadStories = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ scope: "waiting", sort });
      if (q.trim()) params.set("q", q.trim());
      if (category) params.set("category", category);
      if (area) params.set("area", area);
      if (priority) params.set("priority", priority);

      const res = await fetch(`/api/stories?${params.toString()}`);
      const data = await res.json();
      setStories(data.stories ?? []);
    } finally {
      setLoading(false);
    }
  }, [q, category, area, priority, sort]);

  useEffect(() => {
    loadStories();
  }, [loadStories]);

  const toggleSave = async (storyId: string) => {
    const res = await fetch(`/api/stories/${storyId}/save`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      notify(locale === "ar" ? data.errorAr || data.error : data.error, "error");
      return;
    }
    setStories((prev) =>
      prev.map((s) => (s.id === storyId ? { ...s, isSaved: data.saved } : s))
    );
    notify(
      data.saved
        ? locale === "ar"
          ? "تم حفظ القصة في قائمتك"
          : "Story saved"
        : locale === "ar"
          ? "تمت إزالة القصة من المحفوظات"
          : "Removed from saved",
      "success"
    );
  };

  return (
    <div className="wesal-container py-10 sm:py-14">
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-wesal-orange/15 px-3 py-1 text-xs font-bold text-wesal-orange-dark">
            <Lock className="h-3.5 w-3.5" />
            {locale === "ar" ? "ملخصات مجهولة الهوية لحماية المواطنين" : "Anonymized Public-Interest Leads"}
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-wesal-petrol-deep sm:text-4xl">
            {locale === "ar" ? "قصص تبحث عن صحفي" : "Stories Waiting for Journalists"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-wesal-charcoal-muted">
            {locale === "ar"
              ? "قصص وقضايا محلية من مراكز محافظة قنا اعتمدها فريق المراجعة في وِصال وتنتظر صحفياً موثقاً للتواصل مع أصحابها والتحقيق فيها."
              : "Moderator-approved Qena stories ready for verified journalists to adopt, investigate, and report."}
          </p>
        </div>

        {!isVerifiedJournalist && (
          <Link href="/journalists/register" className="wesal-btn-primary shrink-0">
            {locale === "ar" ? "انضم كصحفي موثق لتبني القصص" : "Verify as Journalist to Adopt Leads"}
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="mb-8 wesal-card p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <div className="relative lg:col-span-4">
          <Search className="pointer-events-none absolute top-3 start-3.5 h-4 w-4 text-wesal-charcoal-muted" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={locale === "ar" ? "ابحث في القصص المتاحة..." : "Search waiting stories..."}
            className="wesal-input ps-10"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="wesal-input lg:col-span-3">
          <option value="">{locale === "ar" ? "جميع التصنيفات" : "All Categories"}</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>{locale === "ar" ? c.nameAr : c.nameEn}</option>
          ))}
        </select>
        <select value={area} onChange={(e) => setArea(e.target.value)} className="wesal-input lg:col-span-2">
          <option value="">{locale === "ar" ? "جميع مراكز قنا" : "All Districts"}</option>
          {areas.map((a) => (
            <option key={a.slug} value={a.slug}>{locale === "ar" ? a.nameAr : a.nameEn}</option>
          ))}
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value)} className="wesal-input lg:col-span-1.5">
          <option value="">{locale === "ar" ? "الأولوية" : "Priority"}</option>
          <option value="URGENT">{locale === "ar" ? "عاجلة" : "Urgent"}</option>
          <option value="HIGH">{locale === "ar" ? "مهمة" : "High"}</option>
          <option value="NORMAL">{locale === "ar" ? "عادية" : "Normal"}</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="wesal-input lg:col-span-2">
          <option value="newest">{locale === "ar" ? "الأحدث" : "Newest"}</option>
          <option value="priority">{locale === "ar" ? "الأعلى أولوية" : "Highest Priority"}</option>
          {isVerifiedJournalist && (
            <option value="relevance">{locale === "ar" ? "الأعلى تطابقاً معك" : "Best Match Score"}</option>
          )}
        </select>
      </div>

      {/* Waiting Stories List */}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="wesal-card h-56 animate-pulse bg-wesal-ivory-warm" />
          ))}
        </div>
      ) : stories.length === 0 ? (
        <div className="wesal-card p-12 text-center text-sm text-wesal-charcoal-muted">
          {locale === "ar" ? "لا توجد قصص مطابقة بانتظار صحفي حالياً." : "No matching waiting stories right now."}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {stories.map((story) => (
            <div key={story.id} className="wesal-card-hover flex flex-col justify-between p-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-wesal-petrol/10 px-2.5 py-0.5 text-xs font-bold text-wesal-petrol">
                      <CategoryIcon name={story.category.iconName} className="h-3.5 w-3.5" />
                      {locale === "ar" ? story.category.nameAr : story.category.nameEn}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-wesal-ivory-warm px-2.5 py-0.5 text-xs font-semibold">
                      <MapPin className="h-3 w-3 text-wesal-gold-dark" />
                      {locale === "ar" ? story.area.nameAr : story.area.nameEn}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {story.matchScore !== null && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-wesal-palm/15 px-2.5 py-0.5 text-xs font-extrabold text-wesal-palm-dark">
                        <Sparkles className="h-3 w-3" />
                        {story.matchScore}%
                      </span>
                    )}
                    <PriorityBadge priority={story.priority} locale={locale} />
                  </div>
                </div>

                <h2 className="mt-3 font-display text-lg font-extrabold text-wesal-charcoal">
                  {story.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-wesal-charcoal-muted">
                  {story.summary}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-wesal-border/70 pt-4">
                <div className="flex items-center gap-3 text-xs text-wesal-charcoal-muted">
                  <span>{formatDateLocalized(story.submittedAt, locale)}</span>
                  {story.isConfidential && (
                    <span className="inline-flex items-center gap-1 font-semibold text-wesal-palm">
                      <Lock className="h-3.5 w-3.5" />
                      {locale === "ar" ? "هوية محمية" : "Confidential"}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {isVerifiedJournalist && (
                    <button
                      type="button"
                      onClick={() => toggleSave(story.id)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-wesal-border bg-white text-wesal-petrol hover:bg-wesal-ivory"
                      title={locale === "ar" ? "حفظ القصة" : "Save Story"}
                    >
                      {story.isSaved ? (
                        <BookmarkCheck className="h-4 w-4 text-wesal-orange-dark" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>
                  )}
                  <Link href={`/waiting-stories/${story.id}`} className="wesal-btn-primary text-xs py-2">
                    {locale === "ar" ? "التفاصيل وطلب المتابعة" : "Details & Follow-Up"}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function WaitingStoriesPage() {
  return (
    <Suspense fallback={<div className="wesal-container py-16 text-center text-sm">...</div>}>
      <WaitingStoriesContent />
    </Suspense>
  );
}
