"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bell,
  Bookmark,
  CheckCircle2,
  CreditCard,
  Download,
  FileSearch,
  LayoutDashboard,
  MessageSquare,
  Newspaper,
  PenTool,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  User,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { PriorityBadge, StoryStatusBadge, VerificationBadge } from "@/components/StatusBadges";
import { formatDateLocalized } from "@/lib/i18n";

interface JournalistDashboardPayload {
  stats: {
    receivedLeads: number;
    acceptedStories: number;
    activeInvestigations: number;
    publishedArticles: number;
    unreadMessages: number;
  };
  recommendedMatches: Array<{
    id: string;
    score: number;
    status: string;
    reasons: Array<{ ar: string; en: string; weight: number }>;
    story: {
      id: string;
      trackingCode: string;
      title: string;
      summary: string;
      priority: string;
      submittedAt: string;
      category: { slug: string; nameAr: string; nameEn: string };
      area: { slug: string; nameAr: string; nameEn: string };
    };
  }>;
  activeInvestigations: Array<{
    id: string;
    trackingCode: string;
    title: string;
    detailedDescription: string;
    status: string;
    citizenDisplayName: string;
    category: { nameAr: string; nameEn: string };
    area: { nameAr: string; nameEn: string };
    publishedArticle?: { slug: string; title: string } | null;
  }>;
  savedStories: Array<{
    id: string;
    story: {
      id: string;
      trackingCode: string;
      title: string;
      summary: string;
      category: { nameAr: string; nameEn: string };
      area: { nameAr: string; nameEn: string };
    };
  }>;
  publishedArticles: Array<{
    id: string;
    slug: string;
    title: string;
    status: string;
    viewsCount: number;
    publishedAt: string | null;
    category: { nameAr: string; nameEn: string };
    area: { nameAr: string; nameEn: string };
  }>;
  contactRequests: Array<{
    id: string;
    status: string;
    message: string;
    createdAt: string;
    story: { id: string; trackingCode: string; title: string };
  }>;
  profile: {
    id: string;
    mediaOrganization: string;
    professionalTitle: string;
    syndicateNumber: string | null;
    bio: string | null;
    isAvailable: boolean;
    maxActiveInvestigations: number;
    showPublicContact: boolean;
    publicEmail: string | null;
    interests: Array<{ categoryId: string | null; areaId: string | null; keywords: string | null }>;
    verificationDocuments: Array<{ id: string; documentType: string; originalName: string; status: string }>;
  };
}

function JournalistDashboardContent() {
  const { locale, user, authLoading, refreshAuth, notify } = useApp();
  const params = useSearchParams();
  const [tab, setTab] = useState(params.get("tab") || "overview");

  const [data, setData] = useState<JournalistDashboardPayload | null>(null);
  const [notifications, setNotifications] = useState<
    Array<{ id: string; titleAr: string; titleEn: string; bodyAr: string; bodyEn: string; isRead: boolean; createdAt: string }>
  >([]);
  const [categories, setCategories] = useState<Array<{ id: string; slug: string; nameAr: string; nameEn: string }>>([]);
  const [areas, setAreas] = useState<Array<{ id: string; slug: string; nameAr: string; nameEn: string }>>([]);

  // Filters for recommended/new leads
  const [filterCat, setFilterCat] = useState("");
  const [filterArea, setFilterArea] = useState("");

  // Publish Article Studio State
  const [publishingStoryId, setPublishingStoryId] = useState<string | null>(null);
  const [artTitle, setArtTitle] = useState("");
  const [artSubtitle, setArtSubtitle] = useState("");
  const [artSummary, setArtSummary] = useState("");
  const [artContent, setArtContent] = useState("");
  const [artImage, setArtImage] = useState("/images/story-hospital.jpg");
  const [publishing, setPublishing] = useState(false);

  // Profile Editor State
  const [bio, setBio] = useState("");
  const [mediaOrg, setMediaOrg] = useState("");
  const [profTitle, setProfTitle] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);
  const [showPublicContact, setShowPublicContact] = useState(false);
  const [publicEmail, setPublicEmail] = useState("");
  const [selCats, setSelCats] = useState<string[]>([]);
  const [selAreas, setSelAreas] = useState<string[]>([]);
  const [keywords, setKeywords] = useState("");
  const [docUploadType, setDocUploadType] = useState("SYNDICATE_CARD");

  const isVerified =
    user?.role === "JOURNALIST" && user.journalistProfile?.verificationStatus === "VERIFIED";

  const loadAll = useCallback(async () => {
    const [metaRes, notifRes] = await Promise.all([
      fetch("/api/meta"),
      fetch("/api/notifications"),
    ]);
    if (metaRes.ok) {
      const m = await metaRes.json();
      setCategories(m.categories ?? []);
      setAreas(m.areas ?? []);
    }
    if (notifRes.ok) {
      const n = await notifRes.json();
      setNotifications(n.notifications ?? []);
    }

    if (isVerified) {
      const sp = new URLSearchParams({ scope: "journalist" });
      if (filterCat) sp.set("category", filterCat);
      if (filterArea) sp.set("area", filterArea);
      const res = await fetch(`/api/stories?${sp.toString()}`);
      if (res.ok) {
        const d: JournalistDashboardPayload = await res.json();
        setData(d);
        if (d.profile) {
          setBio(d.profile.bio ?? "");
          setMediaOrg(d.profile.mediaOrganization);
          setProfTitle(d.profile.professionalTitle);
          setIsAvailable(d.profile.isAvailable);
          setShowPublicContact(d.profile.showPublicContact);
          setPublicEmail(d.profile.publicEmail ?? "");
          setSelCats(d.profile.interests.filter((i) => i.categoryId).map((i) => i.categoryId!));
          setSelAreas(d.profile.interests.filter((i) => i.areaId).map((i) => i.areaId!));
          setKeywords(d.profile.interests.map((i) => i.keywords || "").filter(Boolean).join("، "));
        }
      }
    }
  }, [isVerified, filterCat, filterArea]);

  useEffect(() => {
    if (user) loadAll();
  }, [user, loadAll]);

  const handleUploadVerificationDoc = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("purpose", "verification");
    fd.append("documentType", docUploadType);
    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    const d = await res.json();
    if (!res.ok) {
      notify(locale === "ar" ? d.errorAr || d.error : d.error, "error");
      return;
    }
    await refreshAuth();
    notify(locale === "ar" ? "تم رفع مستند التوثيق للجنة المراجعة" : "Verification document uploaded", "success");
  };

  const handleStartInvestigation = async (storyId: string) => {
    const res = await fetch(`/api/stories/${storyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "START_INVESTIGATION" }),
    });
    if (res.ok) {
      notify(locale === "ar" ? "بدأت مرحلة التحقيق الميداني" : "Investigation status activated", "success");
      await loadAll();
    }
  };

  const handlePublishArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publishingStoryId) return;
    setPublishing(true);
    try {
      const res = await fetch("/api/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storyId: publishingStoryId,
          title: artTitle,
          subtitle: artSubtitle || null,
          summary: artSummary,
          content: artContent,
          featuredImageUrl: artImage,
          status: "PUBLISHED",
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        notify(locale === "ar" ? d.errorAr || d.error : d.error, "error");
        return;
      }
      setPublishingStoryId(null);
      setArtTitle("");
      setArtSubtitle("");
      setArtSummary("");
      setArtContent("");
      notify(locale === "ar" ? "تم نشر التحقيق بنجاح في أبرز القصص المنشورة!" : "Investigation published on WESAL!", "success");
      await loadAll();
    } finally {
      setPublishing(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mediaOrganization: mediaOrg,
        professionalTitle: profTitle,
        bio,
        isAvailable,
        showPublicContact,
        publicEmail: publicEmail || null,
        specialtyCategoryIds: selCats,
        coverageAreaIds: selAreas,
        keywords,
      }),
    });
    if (res.ok) {
      notify(
        locale === "ar"
          ? "تم تحديث ملفك الصحفي وإعادة حساب توصيات القصص!"
          : "Profile updated & story recommendations recalculated!",
        "success"
      );
      await loadAll();
    }
  };

  if (authLoading) return <div className="wesal-container py-16 text-center">...</div>;

  if (!user || user.role !== "JOURNALIST") {
    return (
      <div className="wesal-container py-16 max-w-md text-center">
        <div className="wesal-card p-8 space-y-4">
          <PenTool className="mx-auto h-10 w-10 text-wesal-petrol" />
          <h1 className="font-display text-xl font-extrabold text-wesal-petrol-deep">
            {locale === "ar" ? "لوحة الصحفي — للصحفيين المسجلين فقط" : "Journalist Dashboard"}
          </h1>
          <div className="flex flex-col gap-2">
            <Link href="/auth/login" className="wesal-btn-primary">
              {locale === "ar" ? "تسجيل الدخول" : "Sign In"}
            </Link>
            <Link href="/journalists/register" className="wesal-btn-outline">
              {locale === "ar" ? "التقديم كصحفي جديد" : "Apply as Journalist"}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // STRICT VERIFICATION GATE: Unverified journalists see verification tracker & private doc upload only!
  if (!isVerified) {
    const vStatus = user.journalistProfile?.verificationStatus || "PENDING";
    return (
      <div className="wesal-container py-12 max-w-2xl space-y-6">
        <div className="wesal-card p-8 space-y-5 border-wesal-gold">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-extrabold text-wesal-petrol-deep flex items-center gap-2">
              <ShieldAlert className="h-6 w-6 text-wesal-orange-dark" />
              <span>{locale === "ar" ? "حالة توثيق حسابك الصحفي" : "Journalist Verification Status"}</span>
            </h1>
            <VerificationBadge status={vStatus} locale={locale} />
          </div>

          <p className="text-sm leading-relaxed text-wesal-charcoal-muted">
            {locale === "ar"
              ? "لضمان حماية المواطنين ومصداقية منصة وِصال، لا تُفتح ميزات الصحفيين الحصرية (القصص المرشحة، طلبات التواصل، والنشر) إلا بعد اعتماد التوثيق من قِبل إدارة وِصال. التوثيق مجاني بالكامل."
              : "To protect Qena citizens and editorial credibility, journalist features unlock only after administrative verification. Verification is always 100% free."}
          </p>

          <div className="rounded-xl border border-wesal-border bg-wesal-ivory p-5 space-y-3">
            <h2 className="text-sm font-bold text-wesal-petrol">
              {locale === "ar" ? "رفع أو استكمال مستندات إثبات الصفة الصحفية" : "Upload Verification Credentials"}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <select value={docUploadType} onChange={(e) => setDocUploadType(e.target.value)} className="wesal-input text-xs">
                <option value="SYNDICATE_CARD">{locale === "ar" ? "كارنيه نقابة الصحفيين" : "Syndicate Card"}</option>
                <option value="PRESS_ID">{locale === "ar" ? "بطاقة صحفية" : "Press ID"}</option>
                <option value="INSTITUTION_LETTER">{locale === "ar" ? "خطاب المؤسسة الإعلامية" : "Institution Letter"}</option>
                <option value="GOVERNORATE_CERT">{locale === "ar" ? "إفادة توثيق بمحافظة قنا" : "Governorate Cert"}</option>
              </select>
              <label className="wesal-btn-primary text-xs cursor-pointer">
                <Upload className="h-4 w-4" />
                <span>{locale === "ar" ? "رفع مستند جديد (PDF/صورة)" : "Upload Document"}</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadVerificationDoc(f);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const sidebarItems = [
    { key: "overview", icon: LayoutDashboard, ar: "نظرة عامة", en: "Overview" },
    { key: "recommended", icon: Sparkles, ar: `القصص المقترحة لك (${data?.recommendedMatches.length ?? 0})`, en: "Recommended Leads" },
    { key: "active", icon: FileSearch, ar: `تحقيقاتي الجارية (${data?.activeInvestigations.length ?? 0})`, en: "Active Investigations" },
    { key: "requests", icon: Send, ar: `طلبات التواصل (${data?.contactRequests.length ?? 0})`, en: "Contact Requests" },
    { key: "published", icon: Newspaper, ar: `قصصي المنشورة (${data?.publishedArticles.length ?? 0})`, en: "Published Stories" },
    { key: "saved", icon: Bookmark, ar: `القصص المحفوظة (${data?.savedStories.length ?? 0})`, en: "Saved Stories" },
    { key: "notifications", icon: Bell, ar: `الإشعارات (${notifications.filter((n) => !n.isRead).length})`, en: "Notifications" },
    { key: "profile", icon: User, ar: "الملف المهني والمطابقة", en: "Profile & Beats" },
    { key: "settings", icon: Settings, ar: "الاشتراك والإعدادات", en: "Billing & Settings" },
  ];

  return (
    <div className="wesal-container py-8 sm:py-10">
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Dark Petrol Editorial Sidebar (Matching Mockup!) */}
        <aside className="lg:col-span-3 rounded-2xl bg-wesal-petrol-deep p-5 text-white shadow-editorial-lg space-y-5">
          <div className="flex items-center gap-3 border-b border-white/15 pb-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-wesal-gold text-wesal-charcoal font-display text-lg font-extrabold">
              {user.fullName.replace(/^أ\.\s*/, "").slice(0, 1)}
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm font-extrabold">{user.fullName}</h2>
              <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-wesal-gold-light">
                <ShieldCheck className="h-3.5 w-3.5 text-wesal-orange" />
                {locale === "ar" ? "صحفي موثّق" : "Verified Journalist"}
              </span>
            </div>
          </div>

          <nav className="space-y-1">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all ${
                    tab === item.key
                      ? "bg-white text-wesal-petrol-deep shadow"
                      : "text-wesal-ivory/85 hover:bg-white/10"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{locale === "ar" ? item.ar : item.en}</span>
                </button>
              );
            })}
            <Link
              href="/messages"
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold text-wesal-gold-light hover:bg-white/10"
            >
              <MessageSquare className="h-4 w-4 shrink-0" />
              <span>{locale === "ar" ? "المحادثات" : "Messages"}</span>
            </Link>
            <Link
              href="/waiting-stories"
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold text-wesal-orange hover:bg-white/10"
            >
              <FileSearch className="h-4 w-4 shrink-0" />
              <span>{locale === "ar" ? "تصفح جميع قصص قنا" : "Browse All Qena Leads"}</span>
            </Link>
          </nav>
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 space-y-6">
          {/* Top 5 KPIs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { val: data?.stats.receivedLeads ?? 0, ar: "قصص مقترحة", en: "Story Leads", color: "text-wesal-petrol" },
              { val: data?.stats.acceptedStories ?? 0, ar: "طلبات مقبولة", en: "Accepted", color: "text-wesal-turquoise" },
              { val: data?.stats.activeInvestigations ?? 0, ar: "قيد التحقيق", en: "Investigating", color: "text-wesal-orange-dark" },
              { val: data?.stats.publishedArticles ?? 0, ar: "تحقيقات منشورة", en: "Published", color: "text-wesal-palm" },
              { val: data?.stats.unreadMessages ?? 0, ar: "رسائل غير مقروءة", en: "Unread Msgs", color: "text-wesal-charcoal" },
            ].map((stat, i) => (
              <div key={i} className="wesal-card p-4 text-center">
                <div className={`font-display text-2xl font-extrabold ${stat.color}`}>{stat.val}</div>
                <div className="mt-1 text-[11px] font-bold text-wesal-charcoal-muted">
                  {locale === "ar" ? stat.ar : stat.en}
                </div>
              </div>
            ))}
          </div>

          {/* OVERVIEW OR RECOMMENDED LEADS */}
          {(tab === "overview" || tab === "recommended") && (
            <div className="wesal-card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-wesal-petrol-deep flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-wesal-orange" />
                    <span>{locale === "ar" ? "القصص المقترحة لك بالذكاء الجغرافي والتخصصي" : "Intelligently Matched Qena Story Leads"}</span>
                  </h2>
                  <p className="text-xs text-wesal-charcoal-muted">
                    {locale === "ar" ? "مرتبة حسب نسبة التطابق مع تخصصاتك ومراكز التغطية في قنا" : "Ranked by transparent beat, district, and keyword matching"}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)} className="wesal-input py-1.5 text-xs w-auto">
                    <option value="">{locale === "ar" ? "كل التصنيفات" : "All Categories"}</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.slug}>{locale === "ar" ? c.nameAr : c.nameEn}</option>
                    ))}
                  </select>
                  <select value={filterArea} onChange={(e) => setFilterArea(e.target.value)} className="wesal-input py-1.5 text-xs w-auto">
                    <option value="">{locale === "ar" ? "كل مراكز قنا" : "All Districts"}</option>
                    {areas.map((a) => (
                      <option key={a.id} value={a.slug}>{locale === "ar" ? a.nameAr : a.nameEn}</option>
                    ))}
                  </select>
                </div>
              </div>

              {!data || data.recommendedMatches.length === 0 ? (
                <p className="text-sm text-wesal-charcoal-muted py-6 text-center">
                  {locale === "ar" ? "لا توجد قصص مرشحة مطابقة للفلاتر الحالية." : "No matched stories for current filters."}
                </p>
              ) : (
                <div className="space-y-4">
                  {data.recommendedMatches.map((m) => (
                    <div key={m.id} className="rounded-2xl border border-wesal-border bg-wesal-ivory p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-full bg-wesal-petrol px-3 py-0.5 font-extrabold text-white">
                            {locale === "ar" ? `تطابق ${m.score}%` : `${m.score}% Match`}
                          </span>
                          <span className="font-bold text-wesal-petrol">
                            {locale === "ar" ? m.story.category.nameAr : m.story.category.nameEn}
                          </span>
                          <span>•</span>
                          <span className="font-semibold">
                            {locale === "ar" ? m.story.area.nameAr : m.story.area.nameEn}
                          </span>
                          <PriorityBadge priority={m.story.priority} locale={locale} />
                        </div>
                        <Link href={`/waiting-stories/${m.story.id}`} className="wesal-btn-primary text-xs py-1.5 px-3">
                          {locale === "ar" ? "عرض التفاصيل وطلب التواصل" : "Inspect & Contact"}
                        </Link>
                      </div>

                      <h3 className="font-display text-base font-extrabold text-wesal-charcoal">{m.story.title}</h3>
                      <p className="text-xs leading-relaxed text-wesal-charcoal-muted">{m.story.summary}</p>

                      {/* Transparent Reasons */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {m.reasons.map((r, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1 rounded-full border border-wesal-palm/25 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-wesal-palm-dark"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            {locale === "ar" ? r.ar : r.en}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ACTIVE INVESTIGATIONS + ARTICLE PUBLISHING STUDIO */}
          {(tab === "overview" || tab === "active") && (
            <div className="wesal-card p-6 space-y-5">
              <h2 className="font-display text-lg font-extrabold text-wesal-petrol-deep">
                {locale === "ar" ? "تحقيقاتي الجارية واستوديو النشر" : "Active Investigations & Publishing Studio"}
              </h2>

              {!data || data.activeInvestigations.length === 0 ? (
                <p className="text-sm text-wesal-charcoal-muted">
                  {locale === "ar" ? "لا توجد تحقيقات جارية مسندة إليك حالياً." : "No active investigations right now."}
                </p>
              ) : (
                <div className="space-y-4">
                  {data.activeInvestigations.map((inv) => (
                    <div key={inv.id} className="rounded-2xl border border-wesal-border bg-white p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-wesal-petrol">{inv.trackingCode}</span>
                          <StoryStatusBadge status={inv.status} locale={locale} />
                          <span className="text-wesal-charcoal-muted">{inv.citizenDisplayName}</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {inv.status === "ASSIGNED" && (
                            <button
                              type="button"
                              onClick={() => handleStartInvestigation(inv.id)}
                              className="wesal-btn-outline text-xs py-1.5"
                            >
                              {locale === "ar" ? "بدء التحقيق الميداني" : "Start Field Investigation"}
                            </button>
                          )}
                          <Link href="/messages" className="wesal-btn-outline text-xs py-1.5">
                            {locale === "ar" ? "المحادثة مع صاحب القصة" : "Open Chat"}
                          </Link>
                          {!inv.publishedArticle && (
                            <button
                              type="button"
                              onClick={() => {
                                setPublishingStoryId(inv.id);
                                setArtTitle(inv.title);
                              }}
                              className="wesal-btn-primary text-xs py-1.5"
                            >
                              <Newspaper className="h-3.5 w-3.5" />
                              <span>{locale === "ar" ? "كتابة ونشر التحقيق" : "Write & Publish Article"}</span>
                            </button>
                          )}
                        </div>
                      </div>
                      <h3 className="font-display text-base font-extrabold text-wesal-charcoal">{inv.title}</h3>
                      <p className="text-xs leading-relaxed text-wesal-charcoal-muted line-clamp-3">
                        {inv.detailedDescription}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Article Publishing Studio Form */}
              {publishingStoryId && (
                <form
                  onSubmit={handlePublishArticle}
                  className="rounded-2xl border-2 border-wesal-petrol bg-wesal-ivory p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-extrabold text-wesal-petrol-deep">
                      {locale === "ar" ? "استوديو نشر التحقيق عبر وِصال" : "WESAL Verified Article Publishing Studio"}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setPublishingStoryId(null)}
                      className="text-xs font-bold text-red-700"
                    >
                      {locale === "ar" ? "إغلاق" : "Close"}
                    </button>
                  </div>

                  <div>
                    <label className="wesal-label">{locale === "ar" ? "عنوان التحقيق الصحفي *" : "Headline *"}</label>
                    <input value={artTitle} onChange={(e) => setArtTitle(e.target.value)} className="wesal-input" required minLength={8} />
                  </div>
                  <div>
                    <label className="wesal-label">{locale === "ar" ? "العنوان الفرعي (اختياري)" : "Subtitle"}</label>
                    <input value={artSubtitle} onChange={(e) => setArtSubtitle(e.target.value)} className="wesal-input" />
                  </div>
                  <div>
                    <label className="wesal-label">{locale === "ar" ? "ملخص التحقيق (يظهر في البطاقات) *" : "Editorial Summary *"}</label>
                    <textarea rows={2} value={artSummary} onChange={(e) => setArtSummary(e.target.value)} className="wesal-input" required minLength={20} />
                  </div>
                  <div>
                    <label className="wesal-label">{locale === "ar" ? "الصورة الرئيسية للتحقيق" : "Featured Cover Image"}</label>
                    <select value={artImage} onChange={(e) => setArtImage(e.target.value)} className="wesal-input">
                      <option value="/images/story-hospital.jpg">{locale === "ar" ? "صورة صحية / منشأة طبية بقنا" : "Qena Medical Facility"}</option>
                      <option value="/images/story-nile.jpg">{locale === "ar" ? "كورنيش النيل والزراعة بقنا" : "Qena Nile & Agriculture"}</option>
                      <option value="/images/story-tech.jpg">{locale === "ar" ? "ريادة أعمال وتكنولوجيا بقنا" : "Qena Youth Innovation"}</option>
                      <option value="/images/story-youth.jpg">{locale === "ar" ? "مبادرة شبابية ومجتمعية بقنا" : "Qena Youth Initiative"}</option>
                      <option value="/images/hero-dendera.jpg">{locale === "ar" ? "معبد دندرة والتراث القنائي" : "Dendera Heritage Qena"}</option>
                    </select>
                  </div>
                  <div>
                    <label className="wesal-label">{locale === "ar" ? "نص التحقيق الكامل (80 حرفاً على الأقل) *" : "Full Investigation Body *"}</label>
                    <textarea
                      rows={8}
                      value={artContent}
                      onChange={(e) => setArtContent(e.target.value)}
                      className="wesal-input"
                      required
                      minLength={80}
                      placeholder={locale === "ar" ? "اكتب تفاصيل التحقيق الميداني والنتائج الموثقة..." : "Write your verified field investigation..."}
                    />
                  </div>
                  <button type="submit" disabled={publishing} className="wesal-btn-primary">
                    <Newspaper className="h-4 w-4" />
                    <span>{publishing ? "..." : locale === "ar" ? "نشر التحقيق في أبرز القصص المنشورة" : "Publish to WESAL Stories"}</span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* CONTACT REQUESTS TAB */}
          {tab === "requests" && (
            <div className="wesal-card p-6 space-y-4">
              <h2 className="font-display text-lg font-extrabold text-wesal-petrol">
                {locale === "ar" ? "طلبات التواصل المرسلة" : "Sent Contact Requests"}
              </h2>
              {!data || data.contactRequests.length === 0 ? (
                <p className="text-sm text-wesal-charcoal-muted">{locale === "ar" ? "لم ترسل طلبات تواصل بعد." : "No contact requests sent yet."}</p>
              ) : (
                data.contactRequests.map((r) => (
                  <div key={r.id} className="rounded-xl border border-wesal-border bg-wesal-ivory p-4 text-xs space-y-1.5">
                    <div className="flex justify-between font-bold">
                      <span className="text-wesal-petrol">{r.story.title}</span>
                      <span className="rounded-full bg-white px-2.5 py-0.5">{r.status}</span>
                    </div>
                    <p className="text-wesal-charcoal-muted">{r.message}</p>
                    <span className="block text-[10px] text-wesal-charcoal-muted">{formatDateLocalized(r.createdAt, locale)}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {/* PUBLISHED STORIES TAB */}
          {tab === "published" && (
            <div className="wesal-card p-6 space-y-4">
              <h2 className="font-display text-lg font-extrabold text-wesal-petrol">
                {locale === "ar" ? "تحقيقاتي المنشورة عبر وِصال" : "My Published WESAL Articles"}
              </h2>
              {!data || data.publishedArticles.length === 0 ? (
                <p className="text-sm text-wesal-charcoal-muted">{locale === "ar" ? "لم تنشر تحقيقات بعد." : "No published articles yet."}</p>
              ) : (
                data.publishedArticles.map((a) => (
                  <Link key={a.id} href={`/stories/${a.slug}`} className="block rounded-xl border border-wesal-border bg-white p-4 hover:border-wesal-petrol">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-wesal-petrol">{locale === "ar" ? a.category.nameAr : a.category.nameEn} • {locale === "ar" ? a.area.nameAr : a.area.nameEn}</span>
                      <span className="text-wesal-charcoal-muted">{a.viewsCount} {locale === "ar" ? "قراءة" : "views"}</span>
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-wesal-charcoal">{a.title}</h3>
                  </Link>
                ))
              )}
            </div>
          )}

          {/* SAVED STORIES TAB */}
          {tab === "saved" && (
            <div className="wesal-card p-6 space-y-4">
              <h2 className="font-display text-lg font-extrabold text-wesal-petrol">
                {locale === "ar" ? "القصص المحفوظة" : "Saved Stories"}
              </h2>
              {!data || data.savedStories.length === 0 ? (
                <p className="text-sm text-wesal-charcoal-muted">{locale === "ar" ? "لا توجد قصص محفوظة." : "No saved stories yet."}</p>
              ) : (
                data.savedStories.map((sv) => (
                  <Link key={sv.id} href={`/waiting-stories/${sv.story.id}`} className="block rounded-xl border border-wesal-border bg-wesal-ivory p-4 hover:border-wesal-petrol">
                    <p className="font-bold text-sm text-wesal-petrol-deep">{sv.story.title}</p>
                    <p className="mt-1 text-xs text-wesal-charcoal-muted">{sv.story.summary}</p>
                  </Link>
                ))
              )}
            </div>
          )}

          {/* NOTIFICATIONS TAB */}
          {tab === "notifications" && (
            <div className="wesal-card p-6 space-y-3">
              <div className="flex justify-between items-center">
                <h2 className="font-display text-lg font-extrabold text-wesal-petrol">{locale === "ar" ? "الإشعارات" : "Notifications"}</h2>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/notifications", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ markAll: true }),
                    });
                    await loadAll();
                    await refreshAuth();
                  }}
                  className="text-xs font-bold text-wesal-petrol underline"
                >
                  {locale === "ar" ? "تحديد الكل كمقروء" : "Mark All Read"}
                </button>
              </div>
              {notifications.map((n) => (
                <div key={n.id} className={`rounded-xl border p-3.5 text-xs ${n.isRead ? "bg-white border-wesal-border" : "bg-teal-50/60 border-wesal-petrol/40"}`}>
                  <p className="font-bold text-wesal-petrol-deep">{locale === "ar" ? n.titleAr : n.titleEn}</p>
                  <p className="mt-1 text-wesal-charcoal-muted">{locale === "ar" ? n.bodyAr : n.bodyEn}</p>
                </div>
              ))}
            </div>
          )}

          {/* PROFILE & SMART MATCHING BEATS */}
          {tab === "profile" && (
            <form onSubmit={handleSaveProfile} className="wesal-card p-6 space-y-5">
              <h2 className="font-display text-lg font-extrabold text-wesal-petrol">
                {locale === "ar" ? "الملف المهني وإعدادات المطابقة الذكية" : "Professional Profile & Smart Matching Beats"}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="wesal-label">{locale === "ar" ? "المؤسسة الإعلامية" : "Media Organization"}</label>
                  <input value={mediaOrg} onChange={(e) => setMediaOrg(e.target.value)} className="wesal-input" required />
                </div>
                <div>
                  <label className="wesal-label">{locale === "ar" ? "المسمى المهني" : "Professional Title"}</label>
                  <input value={profTitle} onChange={(e) => setProfTitle(e.target.value)} className="wesal-input" required />
                </div>
              </div>
              <div>
                <label className="wesal-label">{locale === "ar" ? "النبذة المهنية" : "Bio"}</label>
                <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="wesal-input" />
              </div>

              <div>
                <p className="wesal-label">{locale === "ar" ? "تخصصاتك الصحفية (للمطابقة الذكية):" : "Your Specialties:"}</p>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => {
                    const active = selCats.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelCats(active ? selCats.filter((x) => x !== c.id) : [...selCats, c.id])}
                        className={`rounded-full border px-3 py-1 text-xs font-bold ${
                          active ? "border-wesal-petrol bg-wesal-petrol text-white" : "border-wesal-border bg-wesal-ivory"
                        }`}
                      >
                        {locale === "ar" ? c.nameAr : c.nameEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="wesal-label">{locale === "ar" ? "نطاق تغطيتك في محافظة قنا:" : "Your Qena Coverage Districts:"}</p>
                <div className="flex flex-wrap gap-2">
                  {areas.map((a) => {
                    const active = selAreas.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setSelAreas(active ? selAreas.filter((x) => x !== a.id) : [...selAreas, a.id])}
                        className={`rounded-full border px-3 py-1 text-xs font-bold ${
                          active ? "border-wesal-palm bg-wesal-palm text-white" : "border-wesal-border bg-wesal-ivory"
                        }`}
                      >
                        {locale === "ar" ? a.nameAr : a.nameEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="wesal-label">{locale === "ar" ? "الكلمات المفتاحية للاهتمامات" : "Matching Keywords"}</label>
                <input value={keywords} onChange={(e) => setKeywords(e.target.value)} className="wesal-input" />
              </div>

              <div className="flex flex-wrap gap-6 text-sm">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={isAvailable} onChange={(e) => setIsAvailable(e.target.checked)} className="h-4 w-4 accent-wesal-petrol" />
                  <span>{locale === "ar" ? "متاح لاستقبال قصص وتحقيقات جديدة" : "Available for new investigations"}</span>
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={showPublicContact} onChange={(e) => setShowPublicContact(e.target.checked)} className="h-4 w-4 accent-wesal-petrol" />
                  <span>{locale === "ar" ? "إظهار بريد العمل في دليل الصحفيين" : "Show work email in directory"}</span>
                </label>
              </div>

              {showPublicContact && (
                <div>
                  <label className="wesal-label">{locale === "ar" ? "بريد العمل العام" : "Public Work Email"}</label>
                  <input type="email" value={publicEmail} onChange={(e) => setPublicEmail(e.target.value)} className="wesal-input max-w-md" />
                </div>
              )}

              <button type="submit" className="wesal-btn-primary">
                {locale === "ar" ? "حفظ وتحديث التوصيات الذكية" : "Save & Refresh Matches"}
              </button>
            </form>
          )}

          {/* BILLING & SETTINGS */}
          {tab === "settings" && (
            <div className="space-y-5">
              <div className="wesal-card p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-wesal-gold-dark">{locale === "ar" ? "اشتراكك الحالي" : "Current Subscription"}</span>
                  <h2 className="mt-1 font-display text-xl font-extrabold text-wesal-petrol">
                    {locale === "ar"
                      ? user.activeSubscription?.planNameAr || "الباقة الأساسية للصحفيين"
                      : user.activeSubscription?.planNameEn || "Journalist Free Plan"}
                  </h2>
                </div>
                <Link href="/subscriptions" className="wesal-btn-primary text-xs">
                  <CreditCard className="h-4 w-4" />
                  <span>{locale === "ar" ? "إدارة الاشتراك والفواتير" : "Manage Billing"}</span>
                </Link>
              </div>

              <div className="wesal-card p-6 space-y-3">
                <h3 className="font-display text-base font-extrabold text-wesal-petrol">
                  {locale === "ar" ? "تصدير البيانات" : "Export Account Data"}
                </h3>
                <a href="/api/account/export" className="wesal-btn-outline text-xs">
                  <Download className="h-4 w-4" />
                  <span>{locale === "ar" ? "تحميل نسخة البيانات (JSON)" : "Download Data (JSON)"}</span>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function JournalistDashboardPage() {
  return (
    <Suspense fallback={<div className="wesal-container py-16 text-center">...</div>}>
      <JournalistDashboardContent />
    </Suspense>
  );
}
