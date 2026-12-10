"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bell,
  Check,
  CreditCard,
  Download,
  FileEdit,
  FilePlus,
  FileText,
  Lock,
  MessageSquare,
  Paperclip,
  Shield,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { StoryStatusBadge } from "@/components/StatusBadges";
import { STORY_STATUS_META } from "@/lib/constants";
import { formatDateLocalized } from "@/lib/i18n";

interface CitizenStory {
  id: string;
  trackingCode: string;
  title: string;
  detailedDescription: string;
  status: string;
  priority: string;
  village: string | null;
  relatedLocation: string | null;
  infoRequestMessage: string | null;
  allowJournalistContact: boolean;
  requestConfidentiality: boolean;
  createdAt: string;
  category: { id: string; nameAr: string; nameEn: string };
  area: { id: string; nameAr: string; nameEn: string };
  assignedJournalist?: {
    id: string;
    fullName: string;
    journalistProfile?: { mediaOrganization: string };
  } | null;
  attachments: Array<{ id: string; originalName: string; fileSize: number }>;
  contactRequests: Array<{
    id: string;
    status: string;
    message: string;
    journalist: { fullName: string; journalistProfile?: { mediaOrganization: string } };
  }>;
  publishedArticle?: { slug: string; title: string } | null;
}

interface NotifItem {
  id: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

function CitizenDashboardContent() {
  const { locale, user, authLoading, refreshAuth, notify } = useApp();
  const params = useSearchParams();
  const [tab, setTab] = useState(params.get("tab") || "stories");

  const [stories, setStories] = useState<CitizenStory[]>([]);
  const [notifications, setNotifications] = useState<NotifItem[]>([]);
  const [areas, setAreas] = useState<Array<{ id: string; nameAr: string; nameEn: string }>>([]);
  const [editingStory, setEditingStory] = useState<CitizenStory | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");

  // Profile & Privacy Form
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [areaId, setAreaId] = useState("");
  const [village, setVillage] = useState("");
  const [allowContactDef, setAllowContactDef] = useState(true);
  const [confidentialDef, setConfidentialDef] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");

  const loadData = useCallback(async () => {
    const [stRes, notifRes, metaRes] = await Promise.all([
      fetch("/api/stories?scope=mine"),
      fetch("/api/notifications"),
      fetch("/api/meta"),
    ]);
    if (stRes.ok) {
      const d = await stRes.json();
      setStories(d.stories ?? []);
    }
    if (notifRes.ok) {
      const d = await notifRes.json();
      setNotifications(d.notifications ?? []);
    }
    if (metaRes.ok) {
      const d = await metaRes.json();
      setAreas(d.areas ?? []);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadData();
      setFullName(user.fullName);
      setPhone(user.phone ?? "");
      setAreaId(user.citizenProfile?.areaId ?? "");
      setVillage(user.citizenProfile?.village ?? "");
      setAllowContactDef(user.citizenProfile?.allowJournalistContactDefault ?? true);
      setConfidentialDef(user.citizenProfile?.confidentialityDefault ?? false);
    }
  }, [user, loadData]);

  const handleUploadMore = async (storyId: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("purpose", "story");
    fd.append("storyId", storyId);
    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    const d = await res.json();
    if (!res.ok) {
      notify(locale === "ar" ? d.errorAr || d.error : d.error, "error");
      return;
    }
    notify(locale === "ar" ? "تم إرفاق المستند الإضافي بنجاح" : "Document attached successfully", "success");
    await loadData();
  };

  const handleSaveEdit = async (e: React.FormEvent, submitNow: boolean) => {
    e.preventDefault();
    if (!editingStory) return;
    const res = await fetch(`/api/stories/${editingStory.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editTitle,
        detailedDescription: editDesc,
        action: submitNow ? "SUBMIT" : "SAVE_DRAFT",
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(locale === "ar" ? d.errorAr || d.error : d.error, "error");
      return;
    }
    setEditingStory(null);
    notify(locale === "ar" ? "تم تحديث القصة بنجاح" : "Story updated", "success");
    await loadData();
  };

  const handleWithdraw = async (storyId: string) => {
    const res = await fetch(`/api/stories/${storyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "WITHDRAW" }),
    });
    if (res.ok) {
      notify(locale === "ar" ? "تم سحب القصة" : "Story withdrawn", "info");
      await loadData();
    }
  };

  const handleContactDecision = async (reqId: string, status: "ACCEPTED" | "DECLINED") => {
    const res = await fetch(`/api/contact-requests/${reqId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify(
        status === "ACCEPTED"
          ? locale === "ar"
            ? "تم القبول وفتح المحادثة الآمنة!"
            : "Accepted & conversation opened!"
          : locale === "ar"
            ? "تم رفض الطلب"
            : "Declined",
        "success"
      );
      await loadData();
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        phone,
        areaId: areaId || null,
        village,
        allowJournalistContactDefault: allowContactDef,
        confidentialityDefault: confidentialDef,
      }),
    });
    if (res.ok) {
      await refreshAuth();
      notify(locale === "ar" ? "تم حفظ إعدادات الحساب والخصوصية" : "Profile & privacy settings saved", "success");
    }
  };

  const handleDeleteAccount = async () => {
    const res = await fetch("/api/account/delete", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: deletePassword }),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(locale === "ar" ? d.errorAr || d.error : d.error, "error");
      return;
    }
    window.location.href = "/";
  };

  if (authLoading) return <div className="wesal-container py-16 text-center">...</div>;

  if (!user) {
    return (
      <div className="wesal-container py-16 max-w-md text-center">
        <div className="wesal-card p-8 space-y-4">
          <h1 className="font-display text-xl font-extrabold text-wesal-petrol">
            {locale === "ar" ? "لوحة صاحب القصة" : "Citizen Dashboard"}
          </h1>
          <Link href="/auth/login" className="wesal-btn-primary w-full">
            {locale === "ar" ? "تسجيل الدخول" : "Sign In"}
          </Link>
        </div>
      </div>
    );
  }

  const allContactRequests = stories.flatMap((s) =>
    s.contactRequests.map((cr) => ({ ...cr, storyTitle: s.title, trackingCode: s.trackingCode }))
  );

  const filteredStories =
    tab === "drafts"
      ? stories.filter((s) => s.status === "DRAFT")
      : tab === "review"
        ? stories.filter((s) => ["SUBMITTED", "UNDER_REVIEW", "NEEDS_INFO", "APPROVED_FOR_DISCOVERY"].includes(s.status))
        : tab === "assigned"
          ? stories.filter((s) => ["ASSIGNED", "IN_INVESTIGATION", "PUBLISHED"].includes(s.status))
          : stories;

  const navItems = [
    { key: "stories", icon: FileText, ar: `جميع قصصي (${stories.length})`, en: `All Stories (${stories.length})` },
    { key: "drafts", icon: FileEdit, ar: `المسودات (${stories.filter((s) => s.status === "DRAFT").length})`, en: "Drafts" },
    { key: "review", icon: Shield, ar: "قيد المراجعة والترشيح", en: "Under Review" },
    { key: "assigned", icon: Check, ar: "قيد التحقيق والمنشورة", en: "Assigned & Published" },
    { key: "requests", icon: MessageSquare, ar: `طلبات التواصل (${allContactRequests.filter((r) => r.status === "PENDING").length})`, en: "Contact Requests" },
    { key: "notifications", icon: Bell, ar: `الإشعارات (${notifications.filter((n) => !n.isRead).length})`, en: "Notifications" },
    { key: "privacy", icon: Lock, ar: "الخصوصية والملف الشخصي", en: "Privacy & Profile" },
    { key: "subscription", icon: CreditCard, ar: "الاشتراك والبيانات", en: "Subscription & Data" },
  ];

  return (
    <div className="wesal-container py-8 sm:py-10">
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 rounded-2xl bg-wesal-petrol-deep p-5 text-white shadow-editorial space-y-5">
          <div className="border-b border-white/15 pb-4">
            <span className="text-[11px] font-bold text-wesal-gold-light">
              {locale === "ar" ? "لوحة صاحب القصة" : "Citizen Dashboard"}
            </span>
            <h2 className="mt-1 font-display text-lg font-extrabold">{user.fullName}</h2>
            <p className="text-xs text-wesal-ivory/75">{user.email}</p>
          </div>

          <Link href="/submit-story" className="wesal-btn-accent w-full text-xs py-2.5">
            <FilePlus className="h-4 w-4" />
            <span>{locale === "ar" ? "إرسال قصة جديدة" : "Submit New Story"}</span>
          </Link>

          <nav className="space-y-1">
            {navItems.map((item) => {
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
                  <span>{locale === "ar" ? item.ar : item.en}</span>
                </button>
              );
            })}
            <Link
              href="/messages"
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold text-wesal-gold-light hover:bg-white/10"
            >
              <MessageSquare className="h-4 w-4 shrink-0" />
              <span>{locale === "ar" ? "مركز المحادثات الآمنة" : "Secure Messages"}</span>
            </Link>
          </nav>
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9 space-y-6">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { val: stories.length, ar: "إجمالي القصص", en: "Total Stories" },
              { val: stories.filter((s) => s.status === "DRAFT").length, ar: "مسودات", en: "Drafts" },
              { val: stories.filter((s) => ["ASSIGNED", "IN_INVESTIGATION"].includes(s.status)).length, ar: "قيد التحقيق", en: "Investigating" },
              { val: stories.filter((s) => s.status === "PUBLISHED").length, ar: "قصص نُشرت", en: "Published" },
            ].map((k, idx) => (
              <div key={idx} className="wesal-card p-4 text-center">
                <div className="font-display text-2xl font-extrabold text-wesal-petrol">{k.val}</div>
                <div className="mt-0.5 text-xs font-semibold text-wesal-charcoal-muted">
                  {locale === "ar" ? k.ar : k.en}
                </div>
              </div>
            ))}
          </div>

          {/* Edit Modal / Inline Box */}
          {editingStory && (
            <form onSubmit={(e) => handleSaveEdit(e, true)} className="wesal-card p-6 border-wesal-orange space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-extrabold text-wesal-petrol">
                  {locale === "ar" ? `تحديث القصة (${editingStory.trackingCode})` : `Edit Story (${editingStory.trackingCode})`}
                </h3>
                <button type="button" onClick={() => setEditingStory(null)}>
                  <X className="h-4 w-4" />
                </button>
              </div>
              <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="wesal-input" required />
              <textarea rows={5} value={editDesc} onChange={(e) => setEditDesc(e.target.value)} className="wesal-input" required />
              <div className="flex gap-2">
                <button type="submit" className="wesal-btn-primary text-xs">
                  {locale === "ar" ? "حفظ وإرسال للمراجعة" : "Save & Submit"}
                </button>
                <button type="button" onClick={(e) => handleSaveEdit(e, false)} className="wesal-btn-outline text-xs">
                  {locale === "ar" ? "حفظ كمسودة" : "Save Draft"}
                </button>
              </div>
            </form>
          )}

          {/* STORIES TABS */}
          {["stories", "drafts", "review", "assigned"].includes(tab) && (
            <div className="space-y-4">
              {filteredStories.length === 0 ? (
                <div className="wesal-card p-10 text-center text-sm text-wesal-charcoal-muted">
                  {locale === "ar" ? "لا توجد قصص في هذا القسم حالياً." : "No stories in this section yet."}
                </div>
              ) : (
                filteredStories.map((story) => {
                  const stepIdx = STORY_STATUS_META[story.status]?.stepIndex ?? 0;
                  const canEdit = ["DRAFT", "SUBMITTED", "NEEDS_INFO"].includes(story.status);
                  return (
                    <div key={story.id} className="wesal-card p-6 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono font-bold text-wesal-petrol">{story.trackingCode}</span>
                            <StoryStatusBadge status={story.status} locale={locale} />
                            <span className="text-wesal-charcoal-muted">
                              {locale === "ar" ? story.category.nameAr : story.category.nameEn} •{" "}
                              {locale === "ar" ? story.area.nameAr : story.area.nameEn}
                            </span>
                          </div>
                          <h3 className="mt-2 font-display text-lg font-extrabold text-wesal-charcoal">
                            {story.title}
                          </h3>
                        </div>
                        <span className="text-xs text-wesal-charcoal-muted">
                          {formatDateLocalized(story.createdAt, locale)}
                        </span>
                      </div>

                      {/* Progress Bar */}
                      {stepIdx >= 0 && (
                        <div className="space-y-1.5">
                          <div className="h-2 w-full rounded-full bg-wesal-ivory-warm overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-wesal-petrol to-wesal-palm transition-all"
                              style={{ width: `${Math.min(100, Math.max(12, Math.round((stepIdx / 6) * 100)))}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-[10px] font-semibold text-wesal-charcoal-muted">
                            <span>{locale === "ar" ? "إرسال" : "Submitted"}</span>
                            <span>{locale === "ar" ? "مراجعة" : "Moderation"}</span>
                            <span>{locale === "ar" ? "ترشيح لصحفي" : "Matched"}</span>
                            <span>{locale === "ar" ? "تحقيق" : "Investigating"}</span>
                            <span>{locale === "ar" ? "نُشرت" : "Published"}</span>
                          </div>
                        </div>
                      )}

                      {story.infoRequestMessage && (
                        <div className="rounded-xl border border-orange-200 bg-orange-50 p-3.5 text-xs text-orange-950">
                          <strong>{locale === "ar" ? "طلب فريق المراجعة:" : "Moderator Request:"}</strong>{" "}
                          {story.infoRequestMessage}
                        </div>
                      )}

                      {story.assignedJournalist && (
                        <div className="rounded-xl border border-wesal-petrol/20 bg-teal-50/60 p-3 text-xs text-wesal-petrol-deep flex flex-wrap items-center justify-between gap-2">
                          <span>
                            <strong>{locale === "ar" ? "الصحفي المتابع:" : "Assigned Journalist:"}</strong>{" "}
                            {story.assignedJournalist.fullName}{" "}
                            {story.assignedJournalist.journalistProfile
                              ? `(${story.assignedJournalist.journalistProfile.mediaOrganization})`
                              : ""}
                          </span>
                          <Link href="/messages" className="font-extrabold underline">
                            {locale === "ar" ? "مراسلة الصحفي" : "Message Journalist"}
                          </Link>
                        </div>
                      )}

                      {story.publishedArticle && (
                        <div className="rounded-xl border border-wesal-palm/40 bg-emerald-50 p-3.5 text-xs flex items-center justify-between">
                          <span className="font-bold text-wesal-palm-dark">
                            {locale === "ar" ? "تم نشر التحقيق على منصة وِصال!" : "Published on WESAL!"}
                          </span>
                          <Link href={`/stories/${story.publishedArticle.slug}`} className="wesal-btn-primary text-xs py-1.5">
                            {locale === "ar" ? "قراءة التحقيق المنشور" : "Read Published Article"}
                          </Link>
                        </div>
                      )}

                      {/* Attachments */}
                      {story.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {story.attachments.map((att) => (
                            <a
                              key={att.id}
                              href={`/api/files/${att.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-wesal-border bg-wesal-ivory px-2.5 py-1 text-xs font-semibold text-wesal-petrol"
                            >
                              <Paperclip className="h-3 w-3" />
                              <span>{att.originalName}</span>
                            </a>
                          ))}
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2 border-t border-wesal-border/70 pt-3">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingStory(story);
                              setEditTitle(story.title);
                              setEditDesc(story.detailedDescription);
                            }}
                            className="wesal-btn-outline text-xs py-1.5 px-3"
                          >
                            <FileEdit className="h-3.5 w-3.5" />
                            <span>{story.status === "DRAFT" ? (locale === "ar" ? "تعديل وإرسال" : "Edit & Submit") : (locale === "ar" ? "تحديث القصة" : "Update Story")}</span>
                          </button>
                        )}

                        {story.status !== "WITHDRAWN" && story.status !== "PUBLISHED" && (
                          <label className="wesal-btn-outline text-xs py-1.5 px-3 cursor-pointer">
                            <Upload className="h-3.5 w-3.5" />
                            <span>{locale === "ar" ? "رفع مستند إضافي" : "Add Document"}</span>
                            <input
                              type="file"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleUploadMore(story.id, f);
                                e.target.value = "";
                              }}
                            />
                          </label>
                        )}

                        {story.status !== "WITHDRAWN" && story.status !== "PUBLISHED" && (
                          <button
                            type="button"
                            onClick={() => handleWithdraw(story.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>{locale === "ar" ? "سحب القصة" : "Withdraw"}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* CONTACT REQUESTS TAB */}
          {tab === "requests" && (
            <div className="wesal-card p-6 space-y-4">
              <h2 className="font-display text-lg font-extrabold text-wesal-petrol">
                {locale === "ar" ? "طلبات التواصل من الصحفيين الموثقين" : "Journalist Contact Requests"}
              </h2>
              {allContactRequests.length === 0 ? (
                <p className="text-sm text-wesal-charcoal-muted">
                  {locale === "ar" ? "لا توجد طلبات تواصل بعد." : "No contact requests yet."}
                </p>
              ) : (
                allContactRequests.map((req) => (
                  <div key={req.id} className="rounded-xl border border-wesal-border bg-wesal-ivory p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-wesal-petrol">
                        {req.journalist.fullName} — {req.journalist.journalistProfile?.mediaOrganization}
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 font-bold">{req.status}</span>
                    </div>
                    <p className="text-xs font-semibold text-wesal-charcoal">{req.storyTitle}</p>
                    <p className="text-xs text-wesal-charcoal-muted">{req.message}</p>
                    {req.status === "PENDING" && (
                      <div className="flex gap-2 pt-1">
                        <button type="button" onClick={() => handleContactDecision(req.id, "ACCEPTED")} className="wesal-btn-primary text-xs py-1.5">
                          {locale === "ar" ? "قبول وفتح محادثة" : "Accept & Open Chat"}
                        </button>
                        <button type="button" onClick={() => handleContactDecision(req.id, "DECLINED")} className="wesal-btn-outline text-xs py-1.5">
                          {locale === "ar" ? "رفض" : "Decline"}
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* NOTIFICATIONS TAB */}
          {tab === "notifications" && (
            <div className="wesal-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-extrabold text-wesal-petrol">
                  {locale === "ar" ? "الإشعارات" : "Notifications"}
                </h2>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/notifications", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ markAll: true }),
                    });
                    await loadData();
                    await refreshAuth();
                  }}
                  className="text-xs font-bold text-wesal-petrol underline"
                >
                  {locale === "ar" ? "تحديد الكل كمقروء" : "Mark All Read"}
                </button>
              </div>
              {notifications.length === 0 ? (
                <p className="text-sm text-wesal-charcoal-muted">{locale === "ar" ? "لا توجد إشعارات." : "No notifications."}</p>
              ) : (
                <div className="space-y-2.5">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-xl border p-4 text-xs ${
                        n.isRead ? "border-wesal-border bg-white" : "border-wesal-petrol/40 bg-teal-50/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-wesal-petrol-deep">{locale === "ar" ? n.titleAr : n.titleEn}</p>
                        <span className="text-[10px] text-wesal-charcoal-muted">{formatDateLocalized(n.createdAt, locale)}</span>
                      </div>
                      <p className="mt-1 text-wesal-charcoal-muted">{locale === "ar" ? n.bodyAr : n.bodyEn}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PRIVACY & PROFILE TAB */}
          {tab === "privacy" && (
            <form onSubmit={handleSaveProfile} className="wesal-card p-6 space-y-4">
              <h2 className="font-display text-lg font-extrabold text-wesal-petrol flex items-center gap-2">
                <User className="h-5 w-5" />
                <span>{locale === "ar" ? "الملف الشخصي وإعدادات الخصوصية" : "Profile & Privacy Settings"}</span>
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="wesal-label">{locale === "ar" ? "الاسم بالكامل" : "Full Name"}</label>
                  <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="wesal-input" required />
                </div>
                <div>
                  <label className="wesal-label">{locale === "ar" ? "رقم الهاتف" : "Phone"}</label>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} className="wesal-input" />
                </div>
                <div>
                  <label className="wesal-label">{locale === "ar" ? "المركز بمحافظة قنا" : "Qena District"}</label>
                  <select value={areaId} onChange={(e) => setAreaId(e.target.value)} className="wesal-input">
                    <option value="">—</option>
                    {areas.map((a) => (
                      <option key={a.id} value={a.id}>{locale === "ar" ? a.nameAr : a.nameEn}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="wesal-label">{locale === "ar" ? "القرية / الحي" : "Village"}</label>
                  <input value={village} onChange={(e) => setVillage(e.target.value)} className="wesal-input" />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm">
                <input type="checkbox" checked={allowContactDef} onChange={(e) => setAllowContactDef(e.target.checked)} className="h-4 w-4 accent-wesal-petrol" />
                <span>{locale === "ar" ? "السماح افتراضياً بطلبات تواصل الصحفيين الموثقين" : "Allow verified journalist contact requests by default"}</span>
              </label>

              <label className="flex items-center gap-2.5 text-sm">
                <input type="checkbox" checked={confidentialDef} onChange={(e) => setConfidentialDef(e.target.checked)} className="h-4 w-4 accent-wesal-petrol" />
                <span>{locale === "ar" ? "تفعيل سرية الهوية افتراضياً في القصص الجديدة" : "Enable source confidentiality by default"}</span>
              </label>

              <button type="submit" className="wesal-btn-primary">
                {locale === "ar" ? "حفظ التغييرات" : "Save Settings"}
              </button>
            </form>
          )}

          {/* SUBSCRIPTION & DATA EXPORT/DELETION */}
          {tab === "subscription" && (
            <div className="space-y-5">
              <div className="wesal-card p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-wesal-gold-dark">{locale === "ar" ? "باقتك الحالية" : "Active Plan"}</span>
                  <h2 className="mt-1 font-display text-xl font-extrabold text-wesal-petrol">
                    {locale === "ar"
                      ? user.activeSubscription?.planNameAr || "الباقة الأساسية"
                      : user.activeSubscription?.planNameEn || "Free Plan"}
                  </h2>
                </div>
                <Link href="/subscriptions" className="wesal-btn-primary text-xs">
                  {locale === "ar" ? "إدارة أو ترقية الاشتراك" : "Manage Subscription"}
                </Link>
              </div>

              <div className="wesal-card p-6 space-y-3">
                <h3 className="font-display text-base font-extrabold text-wesal-petrol">
                  {locale === "ar" ? "تصدير بياناتك الشخصية" : "Personal Data Export"}
                </h3>
                <p className="text-xs text-wesal-charcoal-muted">
                  {locale === "ar" ? "يمكنك تحميل نسخة كاملة من حسابك وقصصك وسجلاتك بصيغة JSON." : "Download a full JSON archive of your account and submissions."}
                </p>
                <a href="/api/account/export" className="wesal-btn-outline text-xs">
                  <Download className="h-4 w-4" />
                  <span>{locale === "ar" ? "تحميل نسخة البيانات (JSON)" : "Download Data Export (JSON)"}</span>
                </a>
              </div>

              <div className="wesal-card p-6 border-red-200 bg-red-50/40 space-y-3">
                <h3 className="font-display text-base font-extrabold text-red-800">
                  {locale === "ar" ? "حذف الحساب نهائياً" : "Delete Account"}
                </h3>
                <p className="text-xs text-red-900/80">
                  {locale === "ar"
                    ? "أدخل كلمة المرور الحالية لتأكيد حذف الحساب وإزالة بياناتك التعريفية."
                    : "Confirm your current password to permanently delete and anonymize your account."}
                </p>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder={locale === "ar" ? "كلمة المرور الحالية" : "Current password"}
                    className="wesal-input max-w-xs"
                  />
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    className="wesal-btn-primary bg-red-700 hover:bg-red-800 text-xs"
                  >
                    {locale === "ar" ? "تأكيد حذف الحساب" : "Confirm Deletion"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CitizenDashboardPage() {
  return (
    <Suspense fallback={<div className="wesal-container py-16 text-center">...</div>}>
      <CitizenDashboardContent />
    </Suspense>
  );
}
