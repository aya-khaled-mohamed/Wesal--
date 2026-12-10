"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  Eye,
  MapPin,
  Newspaper,
  Search,
  UserCheck,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { formatDateLocalized } from "@/lib/i18n";

interface ArticleItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  featuredImageUrl: string | null;
  publishedAt: string;
  viewsCount: number;
  status: string;
  category: { slug: string; nameAr: string; nameEn: string };
  area: { slug: string; nameAr: string; nameEn: string };
  journalist: {
    id: string;
    fullName: string;
    journalistProfile?: { id: string; mediaOrganization: string };
  };
  story?: { trackingCode: string };
}

function PublishedStoriesContent() {
  const { locale } = useApp();
  const searchParams = useSearchParams();

  const [articles, setArticles] = useState<ArticleItem[]>([]);
  const [categories, setCategories] = useState<Array<{ slug: string; nameAr: string; nameEn: string }>>([]);
  const [areas, setAreas] = useState<Array<{ slug: string; nameAr: string; nameEn: string }>>([]);

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [area, setArea] = useState(searchParams.get("area") || "");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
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

  const loadArticles = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (category) params.set("category", category);
      if (area) params.set("area", area);
      params.set("page", String(page));
      params.set("pageSize", "9");

      const res = await fetch(`/api/articles?${params.toString()}`);
      const data = await res.json();
      setArticles(data.articles ?? []);
      setTotalPages(data.pagination?.totalPages ?? 1);
    } finally {
      setLoading(false);
    }
  }, [q, category, area, page]);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  return (
    <div className="wesal-container py-10 sm:py-14">
      {/* Editorial Header */}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-wesal-palm/10 border border-wesal-palm/30 px-3 py-1 text-xs font-bold text-wesal-palm-dark">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {locale === "ar"
              ? "تحقيقات حصرية عبر صحفيي وِصال الموثقين فقط"
              : "Exclusively Verified WESAL Journalist Investigations"}
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-wesal-petrol-deep sm:text-4xl">
            {locale === "ar" ? "أبرز القصص المنشورة" : "Published WESAL Investigations"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-wesal-charcoal-muted">
            {locale === "ar"
              ? "لا نعرض أخباراً منقولة من الإنترنت؛ كل تحقيق هنا بدأ بقصة حقيقية من أهالي قنا وحقّق فيها صحفي موثق عبر منظومة وِصال."
              : "Zero aggregated or external news feeds—every article here originated from a Qena citizen story and was verified by a registered WESAL journalist."}
          </p>
        </div>
        <Link href="/submit-story" className="wesal-btn-accent shrink-0">
          {locale === "ar" ? "شارك قصتك الآن" : "Submit Your Story"}
        </Link>
      </div>

      {/* Category Filter Pills */}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => {
            setCategory("");
            setPage(1);
          }}
          className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
            category === ""
              ? "bg-wesal-petrol text-white"
              : "border border-wesal-border bg-white text-wesal-charcoal hover:border-wesal-petrol"
          }`}
        >
          {locale === "ar" ? "الكل" : "All"}
        </button>
        {categories.map((c) => (
          <button
            key={c.slug}
            type="button"
            onClick={() => {
              setCategory(c.slug);
              setPage(1);
            }}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
              category === c.slug
                ? "bg-wesal-petrol text-white"
                : "border border-wesal-border bg-white text-wesal-charcoal hover:border-wesal-petrol"
            }`}
          >
            {locale === "ar" ? c.nameAr : c.nameEn}
          </button>
        ))}
      </div>

      {/* Search & District Controls */}
      <div className="mb-8 wesal-card p-4 grid gap-3 sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search className="pointer-events-none absolute top-3 start-3.5 h-4 w-4 text-wesal-charcoal-muted" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder={locale === "ar" ? "ابحث في عناوين وتحقيقات وِصال..." : "Search WESAL investigations..."}
            className="wesal-input ps-10"
          />
        </div>
        <div className="sm:col-span-4">
          <select
            value={area}
            onChange={(e) => {
              setArea(e.target.value);
              setPage(1);
            }}
            className="wesal-input"
          >
            <option value="">{locale === "ar" ? "جميع مراكز محافظة قنا" : "All Qena Districts"}</option>
            {areas.map((a) => (
              <option key={a.slug} value={a.slug}>
                {locale === "ar" ? a.nameAr : a.nameEn}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <button
            type="button"
            onClick={() => {
              setQ("");
              setCategory("");
              setArea("");
              setPage(1);
            }}
            className="wesal-btn-outline w-full h-full"
          >
            {locale === "ar" ? "إعادة ضبط" : "Reset"}
          </button>
        </div>
      </div>

      {/* Articles Grid */}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="wesal-card h-80 animate-pulse bg-wesal-ivory-warm" />
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="wesal-card p-12 text-center">
          <Newspaper className="mx-auto h-10 w-10 text-wesal-gold" />
          <h2 className="mt-3 font-display text-lg font-bold text-wesal-charcoal">
            {locale === "ar" ? "لا توجد تحقيقات منشورة مطابقة للبحث" : "No Published Investigations Found"}
          </h2>
          <p className="mt-1 text-sm text-wesal-charcoal-muted">
            {locale === "ar"
              ? "جرّب تغيير التصنيف أو اختيار مركز آخر من مراكز محافظة قنا."
              : "Try adjusting your category or district filters."}
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <Link
                key={article.id}
                href={`/stories/${article.slug}`}
                className="group wesal-card-hover flex flex-col overflow-hidden"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-wesal-ivory-warm">
                  <img
                    src={article.featuredImageUrl || "/images/hero-dendera.jpg"}
                    alt={article.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-3 start-3 rounded-full bg-wesal-petrol/90 px-3 py-1 text-[11px] font-bold text-white">
                    {locale === "ar" ? article.category.nameAr : article.category.nameEn}
                  </span>
                  <span className="absolute bottom-3 end-3 rounded-full bg-wesal-palm/90 px-2.5 py-0.5 text-[10px] font-bold text-white">
                    {locale === "ar" ? "منشور عبر وِصال" : "WESAL Verified"}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-wesal-charcoal-muted">
                    <span className="inline-flex items-center gap-1 font-semibold text-wesal-petrol">
                      <MapPin className="h-3.5 w-3.5 text-wesal-gold-dark" />
                      {locale === "ar" ? article.area.nameAr : article.area.nameEn}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDateLocalized(article.publishedAt, locale)}
                    </span>
                  </div>

                  <h2 className="mt-2.5 font-display text-lg font-extrabold leading-snug text-wesal-charcoal group-hover:text-wesal-petrol">
                    {article.title}
                  </h2>
                  <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-wesal-charcoal-muted">
                    {article.summary}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-wesal-border/70 pt-3 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-wesal-petrol">
                      <UserCheck className="h-4 w-4 text-wesal-palm" />
                      <span>{article.journalist.fullName}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-wesal-charcoal-muted">
                      <Eye className="h-3.5 w-3.5" />
                      {article.viewsCount}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="wesal-btn-outline text-xs py-2"
              >
                {locale === "ar" ? "السابق" : "Previous"}
              </button>
              <span className="text-xs font-bold text-wesal-charcoal-muted px-3">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="wesal-btn-outline text-xs py-2"
              >
                {locale === "ar" ? "التالي" : "Next"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function PublishedStoriesPage() {
  return (
    <Suspense fallback={<div className="wesal-container py-16 text-center text-sm">...</div>}>
      <PublishedStoriesContent />
    </Suspense>
  );
}
