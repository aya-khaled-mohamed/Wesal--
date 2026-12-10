"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Flag,
  MapPin,
  PlusCircle,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { formatDateLocalized } from "@/lib/i18n";

interface ArticleDetail {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  summary: string;
  content: string;
  featuredImageUrl: string | null;
  publishedAt: string;
  viewsCount: number;
  category: { slug: string; nameAr: string; nameEn: string };
  area: { slug: string; nameAr: string; nameEn: string };
  story: { trackingCode: string; submittedAt: string | null };
  journalist: {
    id: string;
    fullName: string;
    journalistProfile?: {
      id: string;
      mediaOrganization: string;
      professionalTitle: string;
      bio: string | null;
      verificationStatus: string;
    };
  };
  updates: Array<{
    id: string;
    title: string;
    content: string;
    createdAt: string;
    author: { fullName: string };
  }>;
}

export default function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { locale, user, notify } = useApp();

  const [article, setArticle] = useState<ArticleDetail | null>(null);
  const [related, setRelated] = useState<
    Array<{
      id: string;
      slug: string;
      title: string;
      featuredImageUrl: string | null;
      publishedAt: string;
      category: { nameAr: string; nameEn: string };
      area: { nameAr: string; nameEn: string };
    }>
  >([]);
  const [loading, setLoading] = useState(true);

  // Add verified update form (for article author / admin)
  const [updateTitle, setUpdateTitle] = useState("");
  const [updateContent, setUpdateContent] = useState("");
  const [savingUpdate, setSavingUpdate] = useState(false);

  // Report modal state
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState("");

  const loadArticle = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/articles/${slug}`);
      if (res.ok) {
        const data = await res.json();
        setArticle(data.article);
        setRelated(data.related ?? []);
      } else {
        setArticle(null);
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadArticle();
  }, [loadArticle]);

  const canPostUpdate =
    article &&
    user &&
    (user.role === "ADMIN" ||
      user.role === "MODERATOR" ||
      (user.id === article.journalist.id &&
        user.journalistProfile?.verificationStatus === "VERIFIED"));

  const handleAddUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!article) return;
    setSavingUpdate(true);
    try {
      const res = await fetch(`/api/articles/${article.slug}/updates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: updateTitle, content: updateContent }),
      });
      if (res.ok) {
        setUpdateTitle("");
        setUpdateContent("");
        notify(locale === "ar" ? "تمت إضافة التحديث الموثق بنجاح" : "Verified update published", "success");
        await loadArticle();
      } else {
        notify(locale === "ar" ? "تعذر نشر التحديث" : "Failed to post update", "error");
      }
    } finally {
      setSavingUpdate(false);
    }
  };

  const handleReportArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!article || reportReason.trim().length < 10) return;
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: "ARTICLE",
        targetId: article.id,
        category: "MISINFORMATION",
        subject: `بلاغ حول تحقيق: ${article.title.slice(0, 80)}`,
        description: reportReason,
      }),
    });
    if (res.ok) {
      setShowReport(false);
      setReportReason("");
      notify(locale === "ar" ? "تم إرسال البلاغ لفريق الإشراف" : "Report submitted for review", "success");
    }
  };

  if (loading) {
    return (
      <div className="wesal-container py-16 max-w-4xl">
        <div className="wesal-card h-96 animate-pulse bg-wesal-ivory-warm" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="wesal-container py-16 max-w-xl text-center">
        <div className="wesal-card p-10">
          <h1 className="font-display text-2xl font-bold text-wesal-petrol">
            {locale === "ar" ? "التحقيق غير موجود" : "Article Not Found"}
          </h1>
          <Link href="/stories" className="wesal-btn-primary mt-6">
            {locale === "ar" ? "العودة لأبرز القصص المنشورة" : "Back to Published Stories"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <article className="wesal-container py-10 sm:py-14">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Main Editorial Article Column */}
        <div className="lg:col-span-8 space-y-6">
          <div className="wesal-card overflow-hidden">
            {/* Meta Header */}
            <div className="p-6 sm:p-8 pb-5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Link
                  href={`/stories?category=${article.category.slug}`}
                  className="rounded-full bg-wesal-petrol px-3 py-1 font-bold text-white"
                >
                  {locale === "ar" ? article.category.nameAr : article.category.nameEn}
                </Link>
                <Link
                  href={`/stories?area=${article.area.slug}`}
                  className="inline-flex items-center gap-1 rounded-full border border-wesal-border bg-wesal-ivory px-3 py-1 font-bold text-wesal-charcoal"
                >
                  <MapPin className="h-3.5 w-3.5 text-wesal-gold-dark" />
                  {locale === "ar" ? article.area.nameAr : article.area.nameEn}
                </Link>
                <span className="inline-flex items-center gap-1 rounded-full bg-wesal-palm/10 px-3 py-1 font-bold text-wesal-palm-dark">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {locale === "ar" ? `تحقيق موثق • ${article.story.trackingCode}` : `WESAL Verified • ${article.story.trackingCode}`}
                </span>
              </div>

              <h1 className="mt-4 font-display text-2xl font-extrabold leading-tight text-wesal-petrol-deep sm:text-4xl">
                {article.title}
              </h1>

              {article.subtitle && (
                <p className="mt-3 text-base font-medium leading-relaxed text-wesal-charcoal-muted">
                  {article.subtitle}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-wesal-border/70 pt-4 text-xs text-wesal-charcoal-muted">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5 font-bold text-wesal-petrol">
                    <UserCheck className="h-4 w-4 text-wesal-palm" />
                    {article.journalist.fullName}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDateLocalized(article.publishedAt, locale)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {article.viewsCount} {locale === "ar" ? "قراءة" : "views"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowReport((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-wesal-charcoal-muted hover:text-red-700"
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>{locale === "ar" ? "إبلاغ عن ملاحظة" : "Report Issue"}</span>
                </button>
              </div>
            </div>

            {/* Featured Photo */}
            {article.featuredImageUrl && (
              <div className="aspect-[16/9] w-full overflow-hidden bg-wesal-ivory-warm">
                <img
                  src={article.featuredImageUrl}
                  alt={article.title}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            {/* Editorial Summary Callout */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="rounded-2xl border-s-4 border-wesal-gold bg-wesal-ivory p-5 text-sm font-semibold leading-relaxed text-wesal-petrol-deep">
                {article.summary}
              </div>

              {/* Full Formatted Article Body */}
              <div className="space-y-4 text-base leading-8 text-wesal-charcoal">
                {article.content.split("\n\n").map((para, i) => {
                  if (para.startsWith("### ")) {
                    return (
                      <h2
                        key={i}
                        className="pt-3 font-display text-xl font-extrabold text-wesal-petrol"
                      >
                        {para.replace("### ", "")}
                      </h2>
                    );
                  }
                  return (
                    <p key={i} className="whitespace-pre-line">
                      {para}
                    </p>
                  );
                })}
              </div>

              {/* Report Box */}
              {showReport && (
                <form
                  onSubmit={handleReportArticle}
                  className="rounded-2xl border border-red-200 bg-red-50/70 p-4 space-y-3"
                >
                  <h3 className="text-sm font-bold text-red-900">
                    {locale === "ar" ? "إرسال بلاغ أو تصحيح تحريري" : "Submit Editorial Concern / Report"}
                  </h3>
                  <textarea
                    rows={3}
                    required
                    minLength={10}
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="wesal-input"
                    placeholder={locale === "ar" ? "اشرح ملاحظتك بدقة..." : "Describe the issue clearly..."}
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="wesal-btn-primary bg-red-700 hover:bg-red-800 text-xs py-2">
                      {locale === "ar" ? "إرسال البلاغ" : "Submit Report"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReport(false)}
                      className="wesal-btn-outline text-xs py-2"
                    >
                      {locale === "ar" ? "إلغاء" : "Cancel"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Verified Chronological Updates Section */}
          <div className="wesal-card p-6 sm:p-8">
            <h2 className="font-display text-lg font-extrabold text-wesal-petrol-deep flex items-center gap-2">
              <Clock className="h-5 w-5 text-wesal-orange" />
              <span>{locale === "ar" ? "التحديثات الميدانية الموثقة" : "Verified Investigation Updates"}</span>
            </h2>

            {article.updates.length === 0 ? (
              <p className="mt-3 text-xs text-wesal-charcoal-muted">
                {locale === "ar"
                  ? "لا توجد تحديثات إضافية بعد نشر التحقيق حتى الآن."
                  : "No post-publication updates recorded yet."}
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {article.updates.map((upd) => (
                  <div
                    key={upd.id}
                    className="rounded-xl border border-wesal-palm/30 bg-emerald-50/50 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-bold text-wesal-palm-dark">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {upd.title}
                      </span>
                      <span className="text-wesal-charcoal-muted">
                        {formatDateLocalized(upd.createdAt, locale)} • {upd.author.fullName}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-wesal-charcoal">{upd.content}</p>
                  </div>
                ))}
              </div>
            )}

            {canPostUpdate && (
              <form onSubmit={handleAddUpdate} className="mt-6 border-t border-wesal-border pt-5 space-y-3">
                <h3 className="text-sm font-bold text-wesal-petrol flex items-center gap-1.5">
                  <PlusCircle className="h-4 w-4" />
                  <span>{locale === "ar" ? "إضافة تحديث موثق جديد" : "Publish Verified Update"}</span>
                </h3>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={updateTitle}
                  onChange={(e) => setUpdateTitle(e.target.value)}
                  className="wesal-input"
                  placeholder={locale === "ar" ? "عنوان التحديث الميداني..." : "Update headline..."}
                />
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  value={updateContent}
                  onChange={(e) => setUpdateContent(e.target.value)}
                  className="wesal-input"
                  placeholder={locale === "ar" ? "تفاصيل التطور الجديد أو استجابة الجهات المعنية..." : "Describe the verified development..."}
                />
                <button type="submit" disabled={savingUpdate} className="wesal-btn-primary text-xs">
                  {savingUpdate ? "..." : locale === "ar" ? "نشر التحديث الموثق" : "Publish Update"}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Sidebar: Journalist Profile + Publication Provenance + Related WESAL Stories */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Journalist Card */}
          <div className="wesal-card p-6 border-wesal-petrol/25">
            <span className="text-xs font-bold text-wesal-gold-dark">
              {locale === "ar" ? "الصحفي مُعدّ التحقيق" : "Investigating Journalist"}
            </span>
            <h3 className="mt-2 font-display text-lg font-extrabold text-wesal-petrol-deep">
              {article.journalist.fullName}
            </h3>
            {article.journalist.journalistProfile && (
              <>
                <p className="mt-1 text-xs font-bold text-wesal-palm">
                  {article.journalist.journalistProfile.mediaOrganization} —{" "}
                  {article.journalist.journalistProfile.professionalTitle}
                </p>
                {article.journalist.journalistProfile.bio && (
                  <p className="mt-3 text-xs leading-relaxed text-wesal-charcoal-muted">
                    {article.journalist.journalistProfile.bio}
                  </p>
                )}
                <Link
                  href={`/journalists/${article.journalist.journalistProfile.id}`}
                  className="wesal-btn-outline mt-4 w-full text-xs py-2"
                >
                  {locale === "ar" ? "عرض ملف الصحفي في الدليل" : "View Verified Profile"}
                </Link>
              </>
            )}
          </div>

          {/* Publication Transparency Box */}
          <div className="wesal-card p-5 bg-wesal-ivory-warm/70 space-y-2 text-xs">
            <h3 className="font-bold text-wesal-petrol">
              {locale === "ar" ? "بطاقة التوثيق والنشر" : "Publication Provenance"}
            </h3>
            <p className="text-wesal-charcoal-muted">
              <strong>{locale === "ar" ? "رقم القصة المرجعي:" : "Origin Story ID:"}</strong>{" "}
              <span className="font-mono">{article.story.trackingCode}</span>
            </p>
            <p className="text-wesal-charcoal-muted">
              <strong>{locale === "ar" ? "المصدر:" : "Workflow:"}</strong>{" "}
              {locale === "ar"
                ? "قصة محلية من قنا مرّت بمراجعة وِصال والتحقق الميداني"
                : "Citizen submission verified through WESAL Qena workflow"}
            </p>
          </div>

          {/* Related WESAL Stories */}
          {related.length > 0 && (
            <div className="wesal-card p-5 space-y-4">
              <h3 className="font-display text-base font-extrabold text-wesal-petrol-deep">
                {locale === "ar" ? "قصص أخرى من وِصال" : "Related WESAL Stories"}
              </h3>
              <div className="space-y-3">
                {related.map((r) => (
                  <Link
                    key={r.id}
                    href={`/stories/${r.slug}`}
                    className="group flex gap-3 rounded-xl p-2 hover:bg-wesal-ivory transition-colors"
                  >
                    <img
                      src={r.featuredImageUrl || "/images/hero-dendera.jpg"}
                      alt={r.title}
                      className="h-16 w-20 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-xs font-bold text-wesal-charcoal group-hover:text-wesal-petrol">
                        {r.title}
                      </p>
                      <span className="mt-1 block text-[11px] text-wesal-charcoal-muted">
                        {locale === "ar" ? r.area.nameAr : r.area.nameEn}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </article>
  );
}
