"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  BellRing,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  FileText,
  Flag,
  FolderKanban,
  LayoutDashboard,
  MessageSquare,
  Newspaper,
  Receipt,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCog,
  Users,
  XCircle,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { PriorityBadge, StoryStatusBadge, VerificationBadge } from "@/components/StatusBadges";
import { formatDateLocalized } from "@/lib/i18n";

interface AdminOverviewData {
  kpis: Record<string, number>;
  users: Array<{
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    role: string;
    status: string;
    createdAt: string;
    _count: { citizenStories: number; publishedArticles: number };
  }>;
  journalists: Array<{
    id: string;
    userId: string;
    mediaOrganization: string;
    professionalTitle: string;
    syndicateNumber: string | null;
    verificationStatus: string;
    verificationNotes: string | null;
    createdAt: string;
    user: { id: string; fullName: string; email: string; phone: string | null; status: string };
    verificationDocuments: Array<{ id: string; documentType: string; originalName: string; status: string }>;
  }>;
  stories: Array<{
    id: string;
    trackingCode: string;
    title: string;
    publicSummary: string | null;
    detailedDescription: string;
    status: string;
    priority: string;
    categoryId: string;
    assignedJournalistId: string | null;
    createdAt: string;
    category: { id: string; nameAr: string; nameEn: string };
    area: { id: string; nameAr: string; nameEn: string };
    citizen: { fullName: string; email: string };
    assignedJournalist: { id: string; fullName: string } | null;
    attachments: Array<{ id: string; originalName: string }>;
  }>;
  categories: Array<{
    id: string;
    slug: string;
    nameAr: string;
    nameEn: string;
    isActive: boolean;
    _count: { stories: number; publishedArticles: number };
  }>;
  matches: Array<{
    id: string;
    score: number;
    status: string;
    reasonsJson: string;
    story: { id: string; trackingCode: string; title: string; status: string; area: { nameAr: string }; category: { nameAr: string } };
    journalistProfile: { id: string; user: { id: string; fullName: string } };
  }>;
  contactRequests: Array<{
    id: string;
    status: string;
    message: string;
    createdAt: string;
    story: { trackingCode: string; title: string };
    journalist: { fullName: string };
    citizen: { fullName: string };
  }>;
  articles: Array<{
    id: string;
    slug: string;
    title: string;
    status: string;
    isFeatured: boolean;
    viewsCount: number;
    publishedAt: string | null;
    journalist: { fullName: string };
    category: { nameAr: string };
    area: { nameAr: string };
  }>;
  plans: Array<{
    id: string;
    code: string;
    audience: string;
    tier: string;
    nameAr: string;
    nameEn: string;
    priceEgp: number;
    limitsJson: string;
    isActive: boolean;
    _count: { subscriptions: number };
  }>;
  payments: Array<{
    id: string;
    invoiceNumber: string;
    provider: string;
    amountEgp: number;
    currency: string;
    status: string;
    createdAt: string;
    user: { fullName: string; email: string };
  }>;
  reports: Array<{
    id: string;
    targetType: string;
    category: string;
    subject: string;
    description: string;
    status: string;
    createdAt: string;
    reporter: { fullName: string; email: string } | null;
  }>;
  inquiries: Array<{
    id: string;
    fullName: string;
    email: string;
    category: string;
    subject: string;
    message: string;
    status: string;
    createdAt: string;
  }>;
  settings: Array<{ key: string; value: string; description: string | null }>;
  auditLogs: Array<{
    id: string;
    action: string;
    entityType: string;
    entityId: string | null;
    ipAddress: string | null;
    createdAt: string;
    actor: { fullName: string; role: string } | null;
  }>;
  areas: Array<{
    id: string;
    nameAr: string;
    nameEn: string;
    _count: { stories: number; publishedArticles: number };
  }>;
}

export default function AdminDashboardPage() {
  const { locale, user, authLoading, notify } = useApp();
  const [module, setModule] = useState("overview");
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  // Local interactive states for moderation / settings / broadcast / plans
  const [modStoryId, setModStoryId] = useState<string | null>(null);
  const [modSummary, setModSummary] = useState("");
  const [modPriority, setModPriority] = useState("NORMAL");
  const [modInfoMsg, setModInfoMsg] = useState("");
  const [modAssignJournalist, setModAssignJournalist] = useState("");
  const [verifyNotes, setVerifyNotes] = useState<Record<string, string>>({});

  // New Category form
  const [newCatSlug, setNewCatSlug] = useState("");
  const [newCatAr, setNewCatAr] = useState("");
  const [newCatEn, setNewCatEn] = useState("");

  // Plan price edit
  const [planEdits, setPlanEdits] = useState<Record<string, { priceEgp: string; limitsJson: string }>>({});

  // Settings edit
  const [settingEdits, setSettingEdits] = useState<Record<string, string>>({});

  // Broadcast notification
  const [bcAudience, setBcAudience] = useState<"ALL" | "CITIZEN" | "JOURNALIST">("ALL");
  const [bcTitleAr, setBcTitleAr] = useState("");
  const [bcTitleEn, setBcTitleEn] = useState("");
  const [bcBodyAr, setBcBodyAr] = useState("");
  const [bcBodyEn, setBcBodyEn] = useState("");

  const isStaff = user?.role === "ADMIN" || user?.role === "MODERATOR";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) {
        const d: AdminOverviewData = await res.json();
        setData(d);
        const pEdits: Record<string, { priceEgp: string; limitsJson: string }> = {};
        for (const p of d.plans) {
          pEdits[p.id] = { priceEgp: String(p.priceEgp), limitsJson: p.limitsJson };
        }
        setPlanEdits(pEdits);

        const sEdits: Record<string, string> = {};
        for (const s of d.settings) sEdits[s.key] = s.value;
        setSettingEdits(sEdits);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isStaff) load();
  }, [isStaff, load]);

  if (authLoading) return <div className="wesal-container py-16 text-center">...</div>;

  if (!isStaff) {
    return (
      <div className="wesal-container py-16 max-w-md text-center">
        <div className="wesal-card p-8 space-y-4">
          <ShieldCheck className="mx-auto h-10 w-10 text-red-600" />
          <h1 className="font-display text-xl font-extrabold text-wesal-petrol-deep">
            {locale === "ar" ? "لوحة الإدارة — وصول مقيد" : "Admin Center — Restricted Access"}
          </h1>
          <p className="text-xs text-wesal-charcoal-muted">
            {locale === "ar"
              ? "هذه اللوحة مخصصة لمديري ومشرفي منصة وِصال فقط."
              : "Authorized WESAL administrators and moderators only."}
          </p>
          <Link href="/auth/login" className="wesal-btn-primary w-full">
            {locale === "ar" ? "تسجيل الدخول بحساب إداري" : "Sign In as Admin"}
          </Link>
        </div>
      </div>
    );
  }

  const verifyJournalist = async (profileId: string, status: string) => {
    const res = await fetch(`/api/admin/journalists/${profileId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        verificationStatus: status,
        verificationNotes: verifyNotes[profileId] || undefined,
      }),
    });
    if (res.ok) {
      notify(locale === "ar" ? `تم تحديث حالة التوثيق إلى ${status}` : `Verification updated to ${status}`, "success");
      await load();
    }
  };

  const moderateStory = async (storyId: string, payload: Record<string, unknown>) => {
    const res = await fetch(`/api/admin/stories/${storyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(locale === "ar" ? d.errorAr || d.error : d.error, "error");
      return;
    }
    notify(
      locale === "ar"
        ? `تم تحديث القصة بنجاح${d.matchesCount ? ` (تم حساب ${d.matchesCount} توصية ذكية)` : ""}`
        : `Story updated${d.matchesCount ? ` (${d.matchesCount} matches computed)` : ""}`,
      "success"
    );
    setModStoryId(null);
    await load();
  };

  const updateUser = async (userId: string, payload: { status?: string; role?: string }) => {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(locale === "ar" ? d.errorAr || d.error : d.error, "error");
      return;
    }
    notify(locale === "ar" ? "تم تحديث الحساب" : "Account updated", "success");
    await load();
  };

  const updateArticle = async (articleId: string, payload: { status?: string; isFeatured?: boolean }) => {
    const res = await fetch(`/api/admin/articles/${articleId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      notify(locale === "ar" ? "تم تحديث المقال" : "Article updated", "success");
      await load();
    }
  };

  const updatePlan = async (planId: string) => {
    const edit = planEdits[planId];
    if (!edit) return;
    const res = await fetch(`/api/admin/plans/${planId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ priceEgp: Number(edit.priceEgp), limitsJson: edit.limitsJson }),
    });
    if (res.ok) {
      notify(locale === "ar" ? "تم تحديث أسعار وحدود الباقة" : "Subscription plan updated", "success");
      await load();
    } else {
      notify(locale === "ar" ? "تأكد من صحة صيغة JSON للحدود" : "Invalid plan payload", "error");
    }
  };

  const modules = [
    { key: "overview", icon: LayoutDashboard, ar: "1. نظرة عامة", en: "1. Overview" },
    { key: "citizens", icon: Users, ar: "2. حسابات المواطنين", en: "2. Citizens" },
    { key: "journalists", icon: UserCog, ar: "3. حسابات الصحفيين", en: "3. Journalists" },
    { key: "verification", icon: FileCheck2, ar: `4. توثيق الصحفيين (${data?.kpis.pendingVerifications ?? 0})`, en: "4. Verification Queue" },
    { key: "moderation", icon: FileText, ar: `5. مراجعة القصص (${data?.kpis.storiesPendingReview ?? 0})`, en: "5. Story Moderation" },
    { key: "categories", icon: FolderKanban, ar: "6. تصنيفات القصص", en: "6. Categories" },
    { key: "matching", icon: Sparkles, ar: "7. المطابقة والإسناد", en: "7. Matching & Assignment" },
    { key: "contacts", icon: MessageSquare, ar: "8. مراقبة طلبات التواصل", en: "8. Contact Requests" },
    { key: "articles", icon: Newspaper, ar: "9. إدارة المحتوى المنشور", en: "9. Published Content" },
    { key: "plans", icon: CreditCard, ar: "10. إدارة الاشتراكات", en: "10. Subscriptions" },
    { key: "payments", icon: Receipt, ar: "11. إدارة المدفوعات", en: "11. Payments" },
    { key: "analytics", icon: BarChart3, ar: "12. التقارير والإحصائيات", en: "12. Analytics" },
    { key: "notifications", icon: BellRing, ar: "13. إرسال الإشعارات", en: "13. Notifications" },
    { key: "reports", icon: Flag, ar: `14. البلاغات والشكاوى (${data?.kpis.openReports ?? 0})`, en: "14. Reports & Inquiries" },
    { key: "settings", icon: Settings, ar: "15. إعدادات المنصة", en: "15. Platform Settings" },
    { key: "audit", icon: Activity, ar: "16. الصلاحيات وسجل النشاط", en: "16. Roles & Audit Logs" },
  ];

  const verifiedJournalistsList =
    data?.journalists.filter((j) => j.verificationStatus === "VERIFIED") ?? [];

  return (
    <div className="wesal-container py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold text-wesal-gold-dark">
            {locale === "ar" ? "مركز التحكم الإداري — منصة وِصال قنا" : "WESAL Qena Administration"}
          </span>
          <h1 className="font-display text-2xl font-extrabold text-wesal-petrol-deep">
            {locale === "ar" ? "لوحة الإدارة والتحرير (16 وحدة)" : "Admin Control Center (16 Modules)"}
          </h1>
        </div>
        <button type="button" onClick={load} className="wesal-btn-outline text-xs py-2">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>{locale === "ar" ? "تحديث البيانات" : "Refresh"}</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* 16-Module Sidebar */}
        <aside className="lg:col-span-3 rounded-2xl bg-wesal-petrol-deep p-4 text-white shadow-editorial-lg">
          <nav className="space-y-1 max-h-[75vh] overflow-y-auto pe-1">
            {modules.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setModule(m.key)}
                  className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-start transition-all ${
                    module === m.key
                      ? "bg-white text-wesal-petrol-deep shadow"
                      : "text-wesal-ivory/85 hover:bg-white/10"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{locale === "ar" ? m.ar : m.en}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Module Workspace */}
        <div className="lg:col-span-9 space-y-6">
          {!data ? (
            <div className="wesal-card p-10 text-center text-sm">
              {locale === "ar" ? "جارٍ تحميل لوحة الإدارة..." : "Loading Admin Center..."}
            </div>
          ) : (
            <>
              {/* MODULE 1: OVERVIEW */}
              {module === "overview" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {[
                      { k: "totalCitizens", ar: "حسابات المواطنين", en: "Citizens" },
                      { k: "verifiedJournalists", ar: "صحفيون موثقون", en: "Verified Journalists" },
                      { k: "pendingVerifications", ar: "طلبات توثيق معلقة", en: "Pending Verifications" },
                      { k: "storiesPendingReview", ar: "قصص تنتظر المراجعة", en: "Pending Review" },
                      { k: "storiesWaitingDiscovery", ar: "قصص تبحث عن صحفي", en: "Waiting Discovery" },
                      { k: "activeInvestigations", ar: "تحقيقات جارية", en: "Active Investigations" },
                      { k: "publishedArticles", ar: "تحقيقات منشورة", en: "Published Articles" },
                      { k: "openReports", ar: "بلاغات مفتوحة", en: "Open Reports" },
                    ].map((card) => (
                      <div key={card.k} className="wesal-card p-4">
                        <div className="font-display text-2xl font-extrabold text-wesal-petrol">
                          {data.kpis[card.k] ?? 0}
                        </div>
                        <div className="mt-1 text-xs font-semibold text-wesal-charcoal-muted">
                          {locale === "ar" ? card.ar : card.en}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="wesal-card p-5 space-y-3">
                      <h2 className="font-display text-sm font-extrabold text-wesal-petrol">
                        {locale === "ar" ? "إجراءات عاجلة مطلوبة" : "Pending Editorial Actions"}
                      </h2>
                      <div className="flex flex-col gap-2 text-xs">
                        <button type="button" onClick={() => setModule("verification")} className="flex justify-between rounded-xl bg-amber-50 p-3 font-bold text-amber-950">
                          <span>{locale === "ar" ? "مراجعة طلبات توثيق الصحفيين" : "Review Journalist Verifications"}</span>
                          <span>{data.kpis.pendingVerifications}</span>
                        </button>
                        <button type="button" onClick={() => setModule("moderation")} className="flex justify-between rounded-xl bg-teal-50 p-3 font-bold text-wesal-petrol-deep">
                          <span>{locale === "ar" ? "فحص القصص المرسلة الجديدة" : "Moderate Submitted Stories"}</span>
                          <span>{data.kpis.storiesPendingReview}</span>
                        </button>
                        <button type="button" onClick={() => setModule("reports")} className="flex justify-between rounded-xl bg-red-50 p-3 font-bold text-red-900">
                          <span>{locale === "ar" ? "معالجة البلاغات والرسائل" : "Resolve Reports & Inquiries"}</span>
                          <span>{(data.kpis.openReports ?? 0) + (data.kpis.newInquiries ?? 0)}</span>
                        </button>
                      </div>
                    </div>

                    <div className="wesal-card p-5 space-y-2.5">
                      <h2 className="font-display text-sm font-extrabold text-wesal-petrol">
                        {locale === "ar" ? "توزيع القصص حسب مراكز قنا" : "Stories by Qena District"}
                      </h2>
                      {data.areas.slice(0, 6).map((a) => (
                        <div key={a.id} className="flex items-center justify-between text-xs">
                          <span className="font-semibold">{locale === "ar" ? a.nameAr : a.nameEn}</span>
                          <span className="font-bold text-wesal-petrol">
                            {a._count.stories} {locale === "ar" ? "قصة" : "stories"} • {a._count.publishedArticles} {locale === "ar" ? "منشور" : "pub"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE 2: CITIZEN ACCOUNTS */}
              {module === "citizens" && (
                <div className="wesal-card p-6 overflow-x-auto">
                  <h2 className="font-display text-lg font-extrabold text-wesal-petrol mb-4">
                    {locale === "ar" ? "إدارة حسابات المواطنين" : "Citizen Account Management"}
                  </h2>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-wesal-border text-wesal-charcoal-muted">
                        <th className="py-2 text-start">{locale === "ar" ? "الاسم" : "Name"}</th>
                        <th className="py-2 text-start">{locale === "ar" ? "البريد" : "Email"}</th>
                        <th className="py-2 text-start">{locale === "ar" ? "القصص" : "Stories"}</th>
                        <th className="py-2 text-start">{locale === "ar" ? "الحالة" : "Status"}</th>
                        <th className="py-2 text-start">{locale === "ar" ? "إجراء" : "Action"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-wesal-border/60">
                      {data.users.filter((u) => u.role === "CITIZEN").map((u) => (
                        <tr key={u.id}>
                          <td className="py-3 font-bold">{u.fullName}</td>
                          <td className="py-3">{u.email}</td>
                          <td className="py-3">{u._count.citizenStories}</td>
                          <td className="py-3 font-bold">{u.status}</td>
                          <td className="py-3">
                            <button
                              type="button"
                              onClick={() => updateUser(u.id, { status: u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" })}
                              className="wesal-btn-outline text-[11px] py-1 px-2.5"
                            >
                              {u.status === "ACTIVE" ? (locale === "ar" ? "إيقاف" : "Suspend") : (locale === "ar" ? "تفعيل" : "Activate")}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* MODULE 3: JOURNALIST ACCOUNTS */}
              {module === "journalists" && (
                <div className="wesal-card p-6 overflow-x-auto">
                  <h2 className="font-display text-lg font-extrabold text-wesal-petrol mb-4">
                    {locale === "ar" ? "إدارة حسابات الصحفيين" : "Journalist Account Management"}
                  </h2>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-wesal-border text-wesal-charcoal-muted">
                        <th className="py-2 text-start">{locale === "ar" ? "الصحفي" : "Journalist"}</th>
                        <th className="py-2 text-start">{locale === "ar" ? "المؤسسة" : "Organization"}</th>
                        <th className="py-2 text-start">{locale === "ar" ? "التوثيق" : "Verification"}</th>
                        <th className="py-2 text-start">{locale === "ar" ? "الحالة" : "Status"}</th>
                        <th className="py-2 text-start">{locale === "ar" ? "إجراء" : "Action"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-wesal-border/60">
                      {data.journalists.map((j) => (
                        <tr key={j.id}>
                          <td className="py-3 font-bold">{j.user.fullName}<div className="text-[10px] text-wesal-charcoal-muted">{j.user.email}</div></td>
                          <td className="py-3">{j.mediaOrganization}</td>
                          <td className="py-3"><VerificationBadge status={j.verificationStatus} locale={locale} /></td>
                          <td className="py-3 font-bold">{j.user.status}</td>
                          <td className="py-3">
                            <button
                              type="button"
                              onClick={() => updateUser(j.user.id, { status: j.user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" })}
                              className="wesal-btn-outline text-[11px] py-1 px-2.5"
                            >
                              {j.user.status === "ACTIVE" ? (locale === "ar" ? "إيقاف الحساب" : "Suspend") : (locale === "ar" ? "تفعيل" : "Activate")}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* MODULE 4: JOURNALIST VERIFICATION QUEUE */}
              {module === "verification" && (
                <div className="space-y-4">
                  <h2 className="font-display text-lg font-extrabold text-wesal-petrol">
                    {locale === "ar" ? "لجنة توثيق الصحفيين وفحص المستندات" : "Journalist Verification Queue"}
                  </h2>
                  {data.journalists.map((j) => (
                    <div key={j.id} className="wesal-card p-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-base font-extrabold text-wesal-petrol-deep">{j.user.fullName}</h3>
                          <p className="text-xs text-wesal-charcoal-muted">
                            {j.professionalTitle} — {j.mediaOrganization} {j.syndicateNumber ? `• ${j.syndicateNumber}` : ""}
                          </p>
                        </div>
                        <VerificationBadge status={j.verificationStatus} locale={locale} />
                      </div>

                      {j.verificationDocuments.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {j.verificationDocuments.map((doc) => (
                            <a
                              key={doc.id}
                              href={`/api/files/${doc.id}?type=verification`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg border border-wesal-petrol/30 bg-teal-50 px-3 py-1 text-xs font-bold text-wesal-petrol underline"
                            >
                              {doc.documentType}: {doc.originalName}
                            </a>
                          ))}
                        </div>
                      )}

                      <input
                        type="text"
                        value={verifyNotes[j.id] ?? j.verificationNotes ?? ""}
                        onChange={(e) => setVerifyNotes((p) => ({ ...p, [j.id]: e.target.value }))}
                        placeholder={locale === "ar" ? "ملاحظات لجنة التوثيق..." : "Reviewer verification notes..."}
                        className="wesal-input text-xs"
                      />

                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => verifyJournalist(j.id, "VERIFIED")} className="wesal-btn-primary text-xs py-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{locale === "ar" ? "اعتماد وتوثيق الصحفي" : "Approve & Verify"}</span>
                        </button>
                        <button type="button" onClick={() => verifyJournalist(j.id, "UNDER_REVIEW")} className="wesal-btn-outline text-xs py-1.5">
                          {locale === "ar" ? "قيد الفحص" : "Mark Under Review"}
                        </button>
                        <button type="button" onClick={() => verifyJournalist(j.id, "REJECTED")} className="wesal-btn-outline text-xs py-1.5 border-red-200 text-red-700">
                          <XCircle className="h-3.5 w-3.5" />
                          <span>{locale === "ar" ? "رفض" : "Reject"}</span>
                        </button>
                        <button type="button" onClick={() => verifyJournalist(j.id, "SUSPENDED")} className="wesal-btn-outline text-xs py-1.5 border-red-300 text-red-800">
                          {locale === "ar" ? "تعليق" : "Suspend"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* MODULE 5: STORY MODERATION QUEUE */}
              {module === "moderation" && (
                <div className="space-y-4">
                  <h2 className="font-display text-lg font-extrabold text-wesal-petrol">
                    {locale === "ar" ? "مراجعة واعتماد قصص المواطنين" : "Story Moderation Queue"}
                  </h2>
                  {data.stories.map((s) => {
                    const isOpen = modStoryId === s.id;
                    return (
                      <div key={s.id} className="wesal-card p-5 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-mono font-bold text-wesal-petrol">{s.trackingCode}</span>
                              <StoryStatusBadge status={s.status} locale={locale} />
                              <PriorityBadge priority={s.priority} locale={locale} />
                              <span className="text-wesal-charcoal-muted">
                                {locale === "ar" ? s.category.nameAr : s.category.nameEn} • {locale === "ar" ? s.area.nameAr : s.area.nameEn}
                              </span>
                            </div>
                            <h3 className="mt-1.5 font-display text-base font-extrabold text-wesal-charcoal">{s.title}</h3>
                            <p className="text-xs text-wesal-charcoal-muted">
                              {locale === "ar" ? "المرسل:" : "Citizen:"} {s.citizen.fullName} ({s.citizen.email})
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setModStoryId(isOpen ? null : s.id);
                              setModSummary(s.publicSummary ?? "");
                              setModPriority(s.priority);
                              setModAssignJournalist(s.assignedJournalistId ?? "");
                              setModInfoMsg("");
                            }}
                            className="wesal-btn-primary text-xs py-1.5"
                          >
                            {isOpen ? (locale === "ar" ? "إغلاق" : "Close") : (locale === "ar" ? "مراجعة وإجراءات" : "Moderate")}
                          </button>
                        </div>

                        {isOpen && (
                          <div className="rounded-xl border border-wesal-border bg-wesal-ivory p-4 space-y-3 text-xs">
                            <p className="whitespace-pre-line text-wesal-charcoal leading-relaxed">
                              <strong>{locale === "ar" ? "النص الكامل (خاص):" : "Full Narrative (Private):"}</strong>{" "}
                              {s.detailedDescription}
                            </p>

                            <div>
                              <label className="wesal-label text-xs">{locale === "ar" ? "الملخص العام المجهول الهوية (للعرض في قصص تبحث عن صحفي):" : "Anonymized Public Summary:"}</label>
                              <textarea rows={2} value={modSummary} onChange={(e) => setModSummary(e.target.value)} className="wesal-input text-xs" />
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                              <div>
                                <label className="wesal-label text-xs">{locale === "ar" ? "مستوى الأولوية:" : "Priority:"}</label>
                                <select value={modPriority} onChange={(e) => setModPriority(e.target.value)} className="wesal-input text-xs">
                                  <option value="LOW">LOW</option>
                                  <option value="NORMAL">NORMAL</option>
                                  <option value="HIGH">HIGH</option>
                                  <option value="URGENT">URGENT</option>
                                </select>
                              </div>
                              <div>
                                <label className="wesal-label text-xs">{locale === "ar" ? "إسناد مباشر لصحفي موثق (اختياري):" : "Direct Journalist Assignment:"}</label>
                                <select value={modAssignJournalist} onChange={(e) => setModAssignJournalist(e.target.value)} className="wesal-input text-xs">
                                  <option value="">{locale === "ar" ? "— بدون إسناد مباشر —" : "— Unassigned —"}</option>
                                  {verifiedJournalistsList.map((vj) => (
                                    <option key={vj.user.id} value={vj.user.id}>
                                      {vj.user.fullName} ({vj.mediaOrganization})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div>
                              <label className="wesal-label text-xs">{locale === "ar" ? "رسالة طلب معلومات إضافية / سبب القرار:" : "Info Request / Moderator Notes:"}</label>
                              <input value={modInfoMsg} onChange={(e) => setModInfoMsg(e.target.value)} className="wesal-input text-xs" />
                            </div>

                            <div className="flex flex-wrap gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() =>
                                  moderateStory(s.id, {
                                    status: "APPROVED_FOR_DISCOVERY",
                                    priority: modPriority,
                                    publicSummary: modSummary,
                                    moderatorNotes: modInfoMsg || undefined,
                                  })
                                }
                                className="wesal-btn-primary text-xs py-1.5"
                              >
                                {locale === "ar" ? "اعتماد للصحفيين + تشغيل المطابقة الذكية" : "Approve & Run Smart Matching"}
                              </button>
                              {modAssignJournalist && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    moderateStory(s.id, {
                                      assignedJournalistId: modAssignJournalist,
                                      priority: modPriority,
                                      publicSummary: modSummary,
                                    })
                                  }
                                  className="wesal-btn-accent text-xs py-1.5"
                                >
                                  {locale === "ar" ? "إسناد مباشر للصحفي المحدد" : "Assign Journalist Now"}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  moderateStory(s.id, {
                                    status: "NEEDS_INFO",
                                    infoRequestMessage: modInfoMsg || "يرجى إرفاق تفاصيل أو مستندات إضافية.",
                                  })
                                }
                                className="wesal-btn-outline text-xs py-1.5"
                              >
                                {locale === "ar" ? "طلب معلومات إضافية" : "Request More Info"}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  moderateStory(s.id, {
                                    status: "REJECTED",
                                    moderatorNotes: modInfoMsg || "لم تستوفِ معايير النشر.",
                                  })
                                }
                                className="wesal-btn-outline text-xs py-1.5 border-red-200 text-red-700"
                              >
                                {locale === "ar" ? "رفض القصة" : "Reject"}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* MODULE 6: STORY CATEGORIES */}
              {module === "categories" && (
                <div className="wesal-card p-6 space-y-5">
                  <h2 className="font-display text-lg font-extrabold text-wesal-petrol">
                    {locale === "ar" ? "إدارة تصنيفات القصص" : "Story Categorization"}
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {data.categories.map((c) => (
                      <div key={c.id} className="flex items-center justify-between rounded-xl border border-wesal-border bg-wesal-ivory p-3.5 text-xs">
                        <div>
                          <p className="font-bold">{c.nameAr} — {c.nameEn}</p>
                          <p className="text-wesal-charcoal-muted">{c._count.stories} stories • {c._count.publishedArticles} published</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch("/api/admin/settings", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                action: "TOGGLE_CATEGORY",
                                category: { id: c.id, isActive: !c.isActive },
                              }),
                            });
                            await load();
                          }}
                          className={`rounded-lg px-2.5 py-1 font-bold ${c.isActive ? "bg-wesal-palm/15 text-wesal-palm-dark" : "bg-stone-200 text-stone-700"}`}
                        >
                          {c.isActive ? (locale === "ar" ? "نشط" : "Active") : (locale === "ar" ? "معطل" : "Disabled")}
                        </button>
                      </div>
                    ))}
                  </div>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await fetch("/api/admin/settings", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "CREATE_CATEGORY",
                          category: { slug: newCatSlug, nameAr: newCatAr, nameEn: newCatEn },
                        }),
                      });
                      if (res.ok) {
                        setNewCatSlug("");
                        setNewCatAr("");
                        setNewCatEn("");
                        notify(locale === "ar" ? "تمت إضافة التصنيف" : "Category added", "success");
                        await load();
                      }
                    }}
                    className="grid gap-2 sm:grid-cols-4 border-t border-wesal-border pt-4"
                  >
                    <input value={newCatSlug} onChange={(e) => setNewCatSlug(e.target.value)} placeholder="slug (e.g. heritage)" className="wesal-input text-xs" required />
                    <input value={newCatAr} onChange={(e) => setNewCatAr(e.target.value)} placeholder="الاسم بالعربية" className="wesal-input text-xs" required />
                    <input value={newCatEn} onChange={(e) => setNewCatEn(e.target.value)} placeholder="English Name" className="wesal-input text-xs" required />
                    <button type="submit" className="wesal-btn-primary text-xs">{locale === "ar" ? "إضافة تصنيف" : "Add Category"}</button>
                  </form>
                </div>
              )}

              {/* MODULE 7: INTELLIGENT MATCHING & ASSIGNMENT */}
              {module === "matching" && (
                <div className="wesal-card p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-extrabold text-wesal-petrol">
                        {locale === "ar" ? "محرك المطابقة الذكية وإسناد القصص" : "Intelligent Matching & Assignment"}
                      </h2>
                      <p className="text-xs text-wesal-charcoal-muted">
                        {locale === "ar" ? "مراجعة نتائج التوصيات وإمكانية الإسناد الإداري المباشر" : "Inspect matching scores and override story assignments"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch("/api/admin/matching/recalculate", { method: "POST" });
                        const d = await res.json();
                        notify(
                          locale === "ar"
                            ? `تمت إعادة الحساب: ${d.storiesProcessed} قصة / ${d.totalMatches} توصية`
                            : `Recalculated: ${d.storiesProcessed} stories / ${d.totalMatches} matches`,
                          "success"
                        );
                        await load();
                      }}
                      className="wesal-btn-primary text-xs"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>{locale === "ar" ? "إعادة تشغيل المطابقة الذكية" : "Recalculate All Matches"}</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {data.matches.map((m) => (
                      <div key={m.id} className="rounded-xl border border-wesal-border bg-wesal-ivory p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-wesal-petrol px-2.5 py-0.5 font-extrabold text-white">{m.score}%</span>
                            <span className="font-bold">{m.story.title}</span>
                          </div>
                          <p className="mt-1 text-wesal-charcoal-muted">
                            {locale === "ar" ? "الصحفي المرشح:" : "Matched Journalist:"}{" "}
                            <strong className="text-wesal-petrol">{m.journalistProfile.user.fullName}</strong> • {m.story.area.nameAr}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            moderateStory(m.story.id, {
                              assignedJournalistId: m.journalistProfile.user.id,
                            })
                          }
                          className="wesal-btn-outline text-xs py-1.5"
                        >
                          {locale === "ar" ? "تأكيد الإسناد الإداري" : "Assign Override"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* MODULE 8: CONTACT REQUEST MONITORING */}
              {module === "contacts" && (
                <div className="wesal-card p-6 overflow-x-auto">
                  <h2 className="font-display text-lg font-extrabold text-wesal-petrol mb-4">
                    {locale === "ar" ? "مراقبة طلبات التواصل" : "Contact Request Monitoring"}
                  </h2>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-wesal-border text-wesal-charcoal-muted">
                        <th className="py-2 text-start">{locale === "ar" ? "القصة" : "Story"}</th>
                        <th className="py-2 text-start">{locale === "ar" ? "الصحفي" : "Journalist"}</th>
                        <th className="py-2 text-start">{locale === "ar" ? "المواطن" : "Citizen"}</th>
                        <th className="py-2 text-start">{locale === "ar" ? "الحالة" : "Status"}</th>
                        <th className="py-2 text-start">{locale === "ar" ? "التاريخ" : "Date"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-wesal-border/60">
                      {data.contactRequests.map((cr) => (
                        <tr key={cr.id}>
                          <td className="py-2.5 font-bold">{cr.story.title}</td>
                          <td className="py-2.5">{cr.journalist.fullName}</td>
                          <td className="py-2.5">{cr.citizen.fullName}</td>
                          <td className="py-2.5 font-bold">{cr.status}</td>
                          <td className="py-2.5 text-wesal-charcoal-muted">{formatDateLocalized(cr.createdAt, locale)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* MODULE 9: PUBLISHED CONTENT MANAGEMENT */}
              {module === "articles" && (
                <div className="wesal-card p-6 space-y-4">
                  <h2 className="font-display text-lg font-extrabold text-wesal-petrol">
                    {locale === "ar" ? "إدارة القصص والتحقيقات المنشورة" : "Published Content Management"}
                  </h2>
                  {data.articles.map((a) => (
                    <div key={a.id} className="rounded-xl border border-wesal-border bg-wesal-ivory p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <Link href={`/stories/${a.slug}`} className="font-bold text-sm text-wesal-petrol hover:underline">
                          {a.title}
                        </Link>
                        <p className="text-wesal-charcoal-muted mt-0.5">
                          {a.journalist.fullName} • {a.category.nameAr} • {a.area.nameAr} • {a.viewsCount} views
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => updateArticle(a.id, { isFeatured: !a.isFeatured })}
                          className={`rounded-lg px-3 py-1.5 font-bold ${a.isFeatured ? "bg-wesal-orange text-wesal-charcoal" : "border border-wesal-border bg-white"}`}
                        >
                          {a.isFeatured ? (locale === "ar" ? "مميز بالرئيسية" : "Featured") : (locale === "ar" ? "تمييز" : "Feature")}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateArticle(a.id, { status: a.status === "PUBLISHED" ? "ARCHIVED" : "PUBLISHED" })}
                          className="wesal-btn-outline text-xs py-1.5"
                        >
                          {a.status === "PUBLISHED" ? (locale === "ar" ? "أرشفة" : "Archive") : (locale === "ar" ? "إعادة نشر" : "Publish")}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* MODULE 10: SUBSCRIPTION PLANS CONFIGURATION */}
              {module === "plans" && (
                <div className="wesal-card p-6 space-y-4">
                  <h2 className="font-display text-lg font-extrabold text-wesal-petrol">
                    {locale === "ar" ? "إدارة خطط الاشتراك والأسعار والحدود" : "Subscription Plans & Limits"}
                  </h2>
                  {data.plans.map((p) => (
                    <div key={p.id} className="rounded-xl border border-wesal-border bg-wesal-ivory p-4 space-y-3 text-xs">
                      <div className="flex flex-wrap justify-between font-bold">
                        <span className="text-wesal-petrol-deep">{p.nameAr} ({p.code})</span>
                        <span>{p._count.subscriptions} {locale === "ar" ? "مشترك نشط" : "active users"}</span>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div>
                          <label className="block mb-1 font-semibold">{locale === "ar" ? "السعر (جنيه مصري)" : "Price (EGP)"}</label>
                          <input
                            type="number"
                            value={planEdits[p.id]?.priceEgp ?? String(p.priceEgp)}
                            onChange={(e) =>
                              setPlanEdits((prev) => ({
                                ...prev,
                                [p.id]: { ...prev[p.id], priceEgp: e.target.value },
                              }))
                            }
                            className="wesal-input text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block mb-1 font-semibold">{locale === "ar" ? "حدود الاستخدام (JSON)" : "Limits JSON"}</label>
                          <input
                            type="text"
                            value={planEdits[p.id]?.limitsJson ?? p.limitsJson}
                            onChange={(e) =>
                              setPlanEdits((prev) => ({
                                ...prev,
                                [p.id]: { ...prev[p.id], limitsJson: e.target.value },
                              }))
                            }
                            className="wesal-input text-xs font-mono"
                          />
                        </div>
                      </div>
                      <button type="button" onClick={() => updatePlan(p.id)} className="wesal-btn-primary text-xs py-1.5">
                        {locale === "ar" ? "حفظ تعديلات الباقة" : "Save Plan"}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* MODULE 11: PAYMENT MANAGEMENT */}
              {module === "payments" && (
                <div className="wesal-card p-6 overflow-x-auto">
                  <h2 className="font-display text-lg font-extrabold text-wesal-petrol mb-4">
                    {locale === "ar" ? "إدارة المدفوعات والفواتير" : "Payments & Invoices"}
                  </h2>
                  {data.payments.length === 0 ? (
                    <p className="text-sm text-wesal-charcoal-muted">{locale === "ar" ? "لا توجد معاملات دفع مسجلة بعد." : "No payment orders recorded yet."}</p>
                  ) : (
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-wesal-border text-wesal-charcoal-muted">
                          <th className="py-2 text-start">Invoice</th>
                          <th className="py-2 text-start">User</th>
                          <th className="py-2 text-start">Amount</th>
                          <th className="py-2 text-start">Provider</th>
                          <th className="py-2 text-start">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-wesal-border/60">
                        {data.payments.map((pay) => (
                          <tr key={pay.id}>
                            <td className="py-2.5 font-mono font-bold">{pay.invoiceNumber}</td>
                            <td className="py-2.5">{pay.user.fullName}</td>
                            <td className="py-2.5 font-bold">{pay.amountEgp} {pay.currency}</td>
                            <td className="py-2.5">{pay.provider}</td>
                            <td className="py-2.5 font-bold">{pay.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* MODULE 12: ANALYTICS */}
              {module === "analytics" && (
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="wesal-card p-6 space-y-3">
                    <h2 className="font-display text-base font-extrabold text-wesal-petrol">
                      {locale === "ar" ? "النشاط حسب مراكز محافظة قنا" : "Activity by Qena District"}
                    </h2>
                    {data.areas.map((a) => (
                      <div key={a.id} className="space-y-1 text-xs">
                        <div className="flex justify-between font-semibold">
                          <span>{locale === "ar" ? a.nameAr : a.nameEn}</span>
                          <span>{a._count.stories}</span>
                        </div>
                        <div className="h-2 rounded-full bg-wesal-ivory-warm overflow-hidden">
                          <div
                            className="h-full bg-wesal-petrol rounded-full"
                            style={{ width: `${Math.min(100, a._count.stories * 18)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="wesal-card p-6 space-y-3">
                    <h2 className="font-display text-base font-extrabold text-wesal-petrol">
                      {locale === "ar" ? "التوزيع حسب التصنيف الصحفي" : "Breakdown by Category"}
                    </h2>
                    {data.categories.map((c) => (
                      <div key={c.id} className="space-y-1 text-xs">
                        <div className="flex justify-between font-semibold">
                          <span>{locale === "ar" ? c.nameAr : c.nameEn}</span>
                          <span>{c._count.stories}</span>
                        </div>
                        <div className="h-2 rounded-full bg-wesal-ivory-warm overflow-hidden">
                          <div
                            className="h-full bg-wesal-palm rounded-full"
                            style={{ width: `${Math.min(100, c._count.stories * 20)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* MODULE 13: BROADCAST NOTIFICATIONS */}
              {module === "notifications" && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await fetch("/api/admin/settings", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "BROADCAST_NOTIFICATION",
                        broadcast: {
                          audience: bcAudience,
                          titleAr: bcTitleAr,
                          titleEn: bcTitleEn || bcTitleAr,
                          bodyAr: bcBodyAr,
                          bodyEn: bcBodyEn || bcBodyAr,
                        },
                      }),
                    });
                    const d = await res.json();
                    if (res.ok) {
                      notify(locale === "ar" ? `تم إرسال الإشعار إلى ${d.sentCount} مستخدم` : `Sent to ${d.sentCount} users`, "success");
                      setBcTitleAr("");
                      setBcTitleEn("");
                      setBcBodyAr("");
                      setBcBodyEn("");
                    }
                  }}
                  className="wesal-card p-6 space-y-4"
                >
                  <h2 className="font-display text-lg font-extrabold text-wesal-petrol">
                    {locale === "ar" ? "إرسال إشعار جماعي لمستخدمي وِصال" : "Broadcast Platform Notification"}
                  </h2>
                  <select value={bcAudience} onChange={(e) => setBcAudience(e.target.value as "ALL" | "CITIZEN" | "JOURNALIST")} className="wesal-input max-w-xs">
                    <option value="ALL">{locale === "ar" ? "جميع المستخدمين" : "All Active Users"}</option>
                    <option value="CITIZEN">{locale === "ar" ? "المواطنين وأصحاب القصص فقط" : "Citizens Only"}</option>
                    <option value="JOURNALIST">{locale === "ar" ? "الصحفيين فقط" : "Journalists Only"}</option>
                  </select>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input value={bcTitleAr} onChange={(e) => setBcTitleAr(e.target.value)} placeholder="عنوان الإشعار بالعربية *" className="wesal-input" required />
                    <input value={bcTitleEn} onChange={(e) => setBcTitleEn(e.target.value)} placeholder="English Title (optional)" className="wesal-input" />
                  </div>
                  <textarea rows={3} value={bcBodyAr} onChange={(e) => setBcBodyAr(e.target.value)} placeholder="نص الإشعار بالعربية *" className="wesal-input" required />
                  <textarea rows={2} value={bcBodyEn} onChange={(e) => setBcBodyEn(e.target.value)} placeholder="English Body (optional)" className="wesal-input" />
                  <button type="submit" className="wesal-btn-primary">{locale === "ar" ? "إرسال الإشعار الآن" : "Send Broadcast"}</button>
                </form>
              )}

              {/* MODULE 14: REPORTS & INQUIRIES */}
              {module === "reports" && (
                <div className="space-y-6">
                  <div className="wesal-card p-6 space-y-3">
                    <h2 className="font-display text-lg font-extrabold text-wesal-petrol">
                      {locale === "ar" ? "البلاغات والشكاوى الفنية والتحريرية" : "Abuse & Technical Reports"}
                    </h2>
                    {data.reports.length === 0 ? (
                      <p className="text-xs text-wesal-charcoal-muted">{locale === "ar" ? "لا توجد بلاغات مسجلة." : "No reports."}</p>
                    ) : (
                      data.reports.map((r) => (
                        <div key={r.id} className="rounded-xl border border-wesal-border bg-wesal-ivory p-4 text-xs space-y-2">
                          <div className="flex justify-between font-bold">
                            <span>[{r.targetType}/{r.category}] {r.subject}</span>
                            <span>{r.status}</span>
                          </div>
                          <p className="text-wesal-charcoal-muted">{r.description}</p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch(`/api/admin/reports/${r.id}`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ kind: "REPORT", status: "RESOLVED" }),
                                });
                                await load();
                              }}
                              className="wesal-btn-primary text-[11px] py-1 px-2.5"
                            >
                              {locale === "ar" ? "تمت المعالجة" : "Resolve"}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch(`/api/admin/reports/${r.id}`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ kind: "REPORT", status: "DISMISSED" }),
                                });
                                await load();
                              }}
                              className="wesal-btn-outline text-[11px] py-1 px-2.5"
                            >
                              {locale === "ar" ? "إغلاق" : "Dismiss"}
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="wesal-card p-6 space-y-3">
                    <h2 className="font-display text-lg font-extrabold text-wesal-petrol">
                      {locale === "ar" ? "رسائل صفحة تواصل معنا" : "Contact Inquiries"}
                    </h2>
                    {data.inquiries.length === 0 ? (
                      <p className="text-xs text-wesal-charcoal-muted">{locale === "ar" ? "لا توجد رسائل." : "No inquiries."}</p>
                    ) : (
                      data.inquiries.map((inq) => (
                        <div key={inq.id} className="rounded-xl border border-wesal-border bg-white p-4 text-xs space-y-1.5">
                          <div className="flex justify-between font-bold">
                            <span>{inq.subject} — {inq.fullName} ({inq.email})</span>
                            <span>{inq.status}</span>
                          </div>
                          <p className="text-wesal-charcoal-muted">{inq.message}</p>
                          {inq.status === "NEW" && (
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch(`/api/admin/reports/${inq.id}`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ kind: "INQUIRY", status: "REPLIED" }),
                                });
                                await load();
                              }}
                              className="wesal-btn-outline text-[11px] py-1"
                            >
                              {locale === "ar" ? "تحديد كمُجاب عليها" : "Mark Replied"}
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* MODULE 15: PLATFORM SETTINGS */}
              {module === "settings" && (
                <div className="wesal-card p-6 space-y-4">
                  <h2 className="font-display text-lg font-extrabold text-wesal-petrol">
                    {locale === "ar" ? "إعدادات المنصة العامة" : "Platform Settings"}
                  </h2>
                  {data.settings.map((s) => (
                    <div key={s.key} className="rounded-xl border border-wesal-border bg-wesal-ivory p-4 space-y-2 text-xs">
                      <label className="font-mono font-bold text-wesal-petrol">{s.key}</label>
                      {s.description && <p className="text-wesal-charcoal-muted">{s.description}</p>}
                      <div className="flex gap-2">
                        <input
                          value={settingEdits[s.key] ?? s.value}
                          onChange={(e) => setSettingEdits((prev) => ({ ...prev, [s.key]: e.target.value }))}
                          className="wesal-input text-xs flex-1"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch("/api/admin/settings", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ action: "UPDATE_SETTING", key: s.key, value: settingEdits[s.key] }),
                            });
                            notify(locale === "ar" ? "تم حفظ الإعداد" : "Setting saved", "success");
                            await load();
                          }}
                          className="wesal-btn-primary text-xs"
                        >
                          {locale === "ar" ? "حفظ" : "Save"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* MODULE 16: USER ROLES, PERMISSIONS & AUDIT LOGS */}
              {module === "audit" && (
                <div className="space-y-6">
                  {user?.role === "ADMIN" && (
                    <div className="wesal-card p-6 overflow-x-auto">
                      <h2 className="font-display text-lg font-extrabold text-wesal-petrol mb-4">
                        {locale === "ar" ? "إدارة الأدوار والصلاحيات (RBAC)" : "User Roles & Permissions (RBAC)"}
                      </h2>
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-wesal-border text-wesal-charcoal-muted">
                            <th className="py-2 text-start">{locale === "ar" ? "المستخدم" : "User"}</th>
                            <th className="py-2 text-start">{locale === "ar" ? "البريد" : "Email"}</th>
                            <th className="py-2 text-start">{locale === "ar" ? "الدور الحالي" : "Role"}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-wesal-border/60">
                          {data.users.map((u) => (
                            <tr key={u.id}>
                              <td className="py-2.5 font-bold">{u.fullName}</td>
                              <td className="py-2.5">{u.email}</td>
                              <td className="py-2.5">
                                <select
                                  value={u.role}
                                  onChange={(e) => updateUser(u.id, { role: e.target.value })}
                                  className="wesal-input py-1 text-xs w-auto"
                                >
                                  <option value="CITIZEN">CITIZEN</option>
                                  <option value="JOURNALIST">JOURNALIST</option>
                                  <option value="MODERATOR">MODERATOR</option>
                                  <option value="ADMIN">ADMIN</option>
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="wesal-card p-6 overflow-x-auto">
                    <h2 className="font-display text-lg font-extrabold text-wesal-petrol mb-4">
                      {locale === "ar" ? "سجل نشاط النظام والتدقيق الأمني" : "System Activity & Audit Logs"}
                    </h2>
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-wesal-border text-wesal-charcoal-muted">
                          <th className="py-2 text-start">{locale === "ar" ? "الإجراء" : "Action"}</th>
                          <th className="py-2 text-start">{locale === "ar" ? "المنفذ" : "Actor"}</th>
                          <th className="py-2 text-start">{locale === "ar" ? "الكيان" : "Entity"}</th>
                          <th className="py-2 text-start">IP</th>
                          <th className="py-2 text-start">{locale === "ar" ? "التوقيت" : "Timestamp"}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-wesal-border/60">
                        {data.auditLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="py-2 font-mono font-bold text-wesal-petrol">{log.action}</td>
                            <td className="py-2">{log.actor ? `${log.actor.fullName} (${log.actor.role})` : "System"}</td>
                            <td className="py-2">{log.entityType}</td>
                            <td className="py-2 font-mono text-wesal-charcoal-muted">{log.ipAddress || "—"}</td>
                            <td className="py-2 text-wesal-charcoal-muted">{formatDateLocalized(log.createdAt, locale)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
