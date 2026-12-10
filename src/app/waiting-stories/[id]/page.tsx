"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  Lock,
  MapPin,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { PriorityBadge, StoryStatusBadge } from "@/components/StatusBadges";
import { formatDateLocalized } from "@/lib/i18n";

interface WaitingDetail {
  id: string;
  trackingCode: string;
  title: string;
  summary: string;
  detailedDescription: string | null;
  status: string;
  priority: string;
  allowJournalistContact: boolean;
  requestConfidentiality: boolean;
  submittedAt: string | null;
  category: { nameAr: string; nameEn: string };
  area: { nameAr: string; nameEn: string };
  citizen: { fullName: string };
  isSaved: boolean;
  myContactRequest: { id: string; status: string; message: string } | null;
  matchInfo: {
    score: number;
    reasons: Array<{ ar: string; en: string; weight: number }>;
  } | null;
}

export default function WaitingStoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { locale, user, notify } = useApp();

  const [story, setStory] = useState<WaitingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [contactMessage, setContactMessage] = useState("");
  const [proposedTime, setProposedTime] = useState("");
  const [sending, setSending] = useState(false);

  const isVerifiedJournalist =
    user?.role === "JOURNALIST" && user.journalistProfile?.verificationStatus === "VERIFIED";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/stories/${id}`);
      if (res.ok) {
        const data = await res.json();
        setStory(data.story);
      } else {
        setStory(null);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggleSave = async () => {
    if (!story) return;
    const res = await fetch(`/api/stories/${story.id}/save`, { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      setStory({ ...story, isSaved: data.saved });
      notify(data.saved ? (locale === "ar" ? "تم حفظ القصة" : "Saved") : (locale === "ar" ? "أزيلت من المحفوظات" : "Removed"), "success");
    } else {
      notify(locale === "ar" ? data.errorAr || data.error : data.error, "error");
    }
  };

  const handleSendContactRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!story) return;
    setSending(true);
    try {
      const res = await fetch("/api/contact-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storyId: story.id,
          message: contactMessage,
          proposedMeetingTime: proposedTime || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(locale === "ar" ? data.errorAr || data.error : data.error, "error");
        return;
      }
      notify(
        locale === "ar"
          ? "تم إرسال طلب التواصل إلى صاحب القصة بنجاح!"
          : "Contact request sent to story owner!",
        "success"
      );
      setContactMessage("");
      setProposedTime("");
      await load();
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="wesal-container py-16 max-w-4xl">
        <div className="wesal-card h-72 animate-pulse bg-wesal-ivory-warm" />
      </div>
    );
  }

  if (!story) {
    return (
      <div className="wesal-container py-16 max-w-xl text-center">
        <div className="wesal-card p-10">
          <h1 className="font-display text-xl font-bold text-wesal-petrol">
            {locale === "ar" ? "القصة غير متاحة" : "Story Unavailable"}
          </h1>
          <Link href="/waiting-stories" className="wesal-btn-primary mt-5">
            {locale === "ar" ? "العودة لقائمة القصص" : "Back to Waiting Stories"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="wesal-container py-10 sm:py-14 max-w-4xl space-y-6">
      <div className="wesal-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-wesal-petrol px-3 py-1 text-xs font-bold text-white">
              {locale === "ar" ? story.category.nameAr : story.category.nameEn}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-wesal-ivory-warm px-3 py-1 text-xs font-bold">
              <MapPin className="h-3.5 w-3.5 text-wesal-gold-dark" />
              {locale === "ar" ? story.area.nameAr : story.area.nameEn}
            </span>
            <PriorityBadge priority={story.priority} locale={locale} />
            <StoryStatusBadge status={story.status} locale={locale} />
          </div>

          {isVerifiedJournalist && (
            <button type="button" onClick={handleToggleSave} className="wesal-btn-outline text-xs py-2">
              {story.isSaved ? <BookmarkCheck className="h-4 w-4 text-wesal-orange-dark" /> : <Bookmark className="h-4 w-4" />}
              <span>{story.isSaved ? (locale === "ar" ? "محفوظة" : "Saved") : (locale === "ar" ? "حفظ القصة" : "Save Story")}</span>
            </button>
          )}
        </div>

        <h1 className="font-display text-2xl font-extrabold text-wesal-petrol-deep sm:text-3xl">
          {story.title}
        </h1>

        <div className="flex flex-wrap items-center gap-4 text-xs text-wesal-charcoal-muted">
          <span className="font-mono font-bold text-wesal-petrol">{story.trackingCode}</span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {formatDateLocalized(story.submittedAt, locale)}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-wesal-palm">
            <Lock className="h-3.5 w-3.5" />
            {story.citizen.fullName}
          </span>
        </div>

        <div className="rounded-2xl border border-wesal-border bg-wesal-ivory p-5">
          <h2 className="text-xs font-bold text-wesal-petrol mb-2">
            {locale === "ar" ? "الملخص المعتمد من فريق وِصال:" : "Moderator-Approved Anonymized Brief:"}
          </h2>
          <p className="text-sm leading-relaxed text-wesal-charcoal">{story.summary}</p>
        </div>

        {story.detailedDescription && (
          <div className="rounded-2xl border border-wesal-palm/30 bg-emerald-50/40 p-5">
            <h2 className="text-xs font-bold text-wesal-palm-dark mb-2">
              {locale === "ar" ? "التفاصيل الكاملة المصرح لك بالاطلاع عليها:" : "Authorized Full Details:"}
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-wesal-charcoal">
              {story.detailedDescription}
            </p>
          </div>
        )}

        {/* Transparent Smart Matching Score Explanation */}
        {story.matchInfo && (
          <div className="rounded-2xl border border-wesal-petrol/25 bg-teal-50/60 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-wesal-petrol flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-wesal-orange-dark" />
                {locale === "ar" ? "لماذا رُشّحت هذه القصة لك؟" : "Why Was This Story Recommended to You?"}
              </h2>
              <span className="rounded-full bg-wesal-petrol px-3 py-1 text-xs font-extrabold text-white">
                {locale === "ar" ? `نسبة التطابق ${story.matchInfo.score}%` : `${story.matchInfo.score}% Match`}
              </span>
            </div>
            <ul className="mt-3 space-y-1.5 text-xs text-wesal-petrol-deep">
              {story.matchInfo.reasons.map((r, i) => (
                <li key={i} className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-wesal-palm" />
                  <span>{locale === "ar" ? r.ar : r.en}</span>
                  <span className="text-wesal-charcoal-muted">(+{r.weight})</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Contact Request Action Card (Strictly for Admin-Verified Journalists!) */}
      <div className="wesal-card p-6 sm:p-8">
        <h2 className="font-display text-lg font-extrabold text-wesal-petrol-deep flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-wesal-palm" />
          <span>{locale === "ar" ? "طلب التواصل والمتابعة الصحفية" : "Request Follow-Up & Citizen Contact"}</span>
        </h2>

        {!isVerifiedJournalist ? (
          <div className="mt-4 rounded-xl border border-wesal-gold/60 bg-wesal-ivory p-5 text-sm text-wesal-charcoal-muted space-y-3">
            <p>
              {locale === "ar"
                ? "لحماية المواطنين وضمان المهنية، يُسمح فقط للصحفيين الموثّقين من قِبل إدارة وِصال بإرسال طلبات تواصل لأصحاب القصص."
                : "To protect citizens, only admin-verified WESAL journalists can send contact requests to story owners."}
            </p>
            <div className="flex flex-wrap gap-2">
              {!user ? (
                <>
                  <Link href="/auth/login" className="wesal-btn-primary text-xs">
                    {locale === "ar" ? "تسجيل دخول الصحفيين" : "Journalist Sign In"}
                  </Link>
                  <Link href="/journalists/register" className="wesal-btn-outline text-xs">
                    {locale === "ar" ? "التقديم للتوثيق كصحفي" : "Apply as Journalist"}
                  </Link>
                </>
              ) : (
                <Link href="/dashboard/journalist" className="wesal-btn-primary text-xs">
                  {locale === "ar" ? "متابعة حالة التوثيق" : "Check Verification Status"}
                </Link>
              )}
            </div>
          </div>
        ) : story.myContactRequest ? (
          <div className="mt-4 rounded-xl border border-wesal-palm/30 bg-emerald-50/70 p-5 text-sm space-y-2">
            <p className="font-bold text-wesal-palm-dark">
              {locale === "ar"
                ? `لقد أرسلت طلب تواصل بالفعل — الحالة الحالية: ${story.myContactRequest.status}`
                : `Contact Request Already Sent — Status: ${story.myContactRequest.status}`}
            </p>
            <p className="text-xs text-wesal-charcoal-muted">{story.myContactRequest.message}</p>
            {story.myContactRequest.status === "ACCEPTED" && (
              <Link href="/messages" className="wesal-btn-primary mt-2 text-xs">
                {locale === "ar" ? "فتح المحادثة الآمنة في مركز التواصل" : "Open Secure Conversation"}
              </Link>
            )}
          </div>
        ) : !story.allowJournalistContact ? (
          <p className="mt-3 text-sm text-wesal-charcoal-muted">
            {locale === "ar"
              ? "صاحب القصة فضّل عدم استقبال طلبات تواصل مباشرة في الوقت الحالي."
              : "The story owner currently disabled direct contact requests."}
          </p>
        ) : (
          <form onSubmit={handleSendContactRequest} className="mt-4 space-y-4">
            <div>
              <label className="wesal-label">
                {locale === "ar" ? "رسالتك التعريفية لصاحب القصة *" : "Introduction Message to Story Owner *"}
              </label>
              <textarea
                rows={4}
                required
                minLength={10}
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                className="wesal-input"
                placeholder={
                  locale === "ar"
                    ? "عرّف بنفسك وبمؤسستك الإعلامية وزاوية التحقيق المقترحة مع طمأنة المواطن حول حماية خصوصيته..."
                    : "Introduce yourself, your media outlet, and how you plan to verify and cover this story responsibly..."
                }
              />
            </div>
            <div>
              <label className="wesal-label">
                {locale === "ar" ? "موعد مقترح للتواصل (اختياري)" : "Proposed Meeting / Call Time (Optional)"}
              </label>
              <input
                type="datetime-local"
                value={proposedTime}
                onChange={(e) => setProposedTime(e.target.value)}
                className="wesal-input max-w-xs"
              />
            </div>
            <button type="submit" disabled={sending} className="wesal-btn-primary">
              <Send className="h-4 w-4" />
              <span>
                {sending
                  ? locale === "ar"
                    ? "جارٍ إرسال الطلب..."
                    : "Sending Request..."
                  : locale === "ar"
                    ? "إرسال طلب التواصل الآمن"
                    : "Send Contact Request"}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
