"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Eye,
  FileText,
  Lock,
  Paperclip,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface MetaCategory {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
}

interface MetaArea {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  villages: Array<{ id: string; nameAr: string; nameEn: string }>;
}

interface UploadedFile {
  id: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  url: string;
}

export default function SubmitStoryPage() {
  const { locale, user, refreshAuth, notify } = useApp();
  const [step, setStep] = useState(1);
  const [previewMode, setPreviewMode] = useState(false);

  const [categories, setCategories] = useState<MetaCategory[]>([]);
  const [areas, setAreas] = useState<MetaArea[]>([]);

  // Step 1: Personal Info (used if guest registers inline)
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  // Step 2: Story Information
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [areaId, setAreaId] = useState("");
  const [village, setVillage] = useState("");
  const [relatedLocation, setRelatedLocation] = useState("");
  const [detailedDescription, setDetailedDescription] = useState("");

  // Step 3: Attachments
  const [uploads, setUploads] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);

  // Step 4: Privacy & Consent
  const [allowJournalistContact, setAllowJournalistContact] = useState(true);
  const [requestConfidentiality, setRequestConfidentiality] = useState(false);
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);
  const [confirmedAccuracy, setConfirmedAccuracy] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submittedStory, setSubmittedStory] = useState<{
    id: string;
    trackingCode: string;
    title: string;
    status: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/meta")
      .then((r) => r.json())
      .then((data) => {
        setCategories(data.categories ?? []);
        setAreas(data.areas ?? []);
        if (data.categories?.[0]) setCategoryId((prev) => prev || data.categories[0].id);
        if (data.areas?.[0]) setAreaId((prev) => prev || data.areas[0].id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setEmail(user.email);
      setPhone(user.phone ?? "");
      if (user.citizenProfile) {
        setAllowJournalistContact(user.citizenProfile.allowJournalistContactDefault);
        setRequestConfidentiality(user.citizenProfile.confidentialityDefault);
      }
    }
  }, [user]);

  const selectedArea = areas.find((a) => a.id === areaId);
  const selectedCategory = categories.find((c) => c.id === categoryId);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (!user) {
      notify(
        locale === "ar"
          ? "لرفع مرفقات الآن يرجى تسجيل الدخول أولاً أو إرسال القصة ثم إضافة المرفقات من لوحة التحكم."
          : "Please sign in first to upload files directly, or attach them from your dashboard right after submitting.",
        "info"
      );
      return;
    }

    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("purpose", "story");
        const res = await fetch("/api/uploads", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) {
          notify(locale === "ar" ? data.errorAr || data.error : data.error, "error");
        } else {
          setUploads((prev) => [...prev, data.attachment]);
          notify(locale === "ar" ? `تم رفع الملف: ${file.name}` : `Uploaded: ${file.name}`, "success");
        }
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (isDraft: boolean) => {
    setErrorMsg("");

    if (!user) {
      if (fullName.trim().length < 3 || !email.includes("@") || password.length < 8) {
        setErrorMsg(
          locale === "ar"
            ? "يرجى استكمال الاسم والبريد الإلكتروني وكلمة المرور (8 أحرف على الأقل) في الخطوة الأولى."
            : "Please complete your name, email, and an 8+ character password in Step 1."
        );
        setStep(1);
        return;
      }
    }

    if (title.trim().length < 5 || detailedDescription.trim().length < 20) {
      setErrorMsg(
        locale === "ar"
          ? "يرجى إدخال عنوان واضح للقصة ووصف تفصيلي لا يقل عن 20 حرفاً."
          : "Please enter a clear title (5+ chars) and detailed story description (20+ chars)."
      );
      setStep(2);
      return;
    }

    if (!isDraft && (!agreedPrivacy || !confirmedAccuracy)) {
      setErrorMsg(
        locale === "ar"
          ? "يرجى الموافقة على سياسة الخصوصية وتأكيد صحة المعلومات قبل الإرسال النهائي."
          : "Please agree to the privacy policy and confirm accuracy before final submission."
      );
      setStep(4);
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        title,
        categoryId,
        areaId,
        village: village || null,
        relatedLocation: relatedLocation || null,
        detailedDescription,
        allowJournalistContact,
        requestConfidentiality,
        agreedPrivacy: isDraft ? true : agreedPrivacy,
        confirmedAccuracy: isDraft ? true : confirmedAccuracy,
        isDraft,
        attachmentIds: uploads.map((u) => u.id),
      };

      if (!user) {
        payload.citizenRegistration = {
          fullName,
          email,
          phone,
          password,
        };
      }

      const res = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(locale === "ar" ? data.errorAr || data.error : data.error);
        return;
      }

      await refreshAuth();
      setSubmittedStory(data.story);
      notify(
        isDraft
          ? locale === "ar"
            ? "تم حفظ القصة كمسودة بنجاح"
            : "Story saved as draft"
          : locale === "ar"
            ? "تم إرسال قصتك بنجاح!"
            : "Story submitted successfully!",
        "success"
      );
    } catch {
      setErrorMsg(locale === "ar" ? "تعذر الاتصال بالخادم." : "Network error while submitting.");
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = [
    { num: 1, ar: "البيانات الشخصية", en: "Personal Info" },
    { num: 2, ar: "تفاصيل القصة", en: "Story Details" },
    { num: 3, ar: "المرفقات والأدلة", en: "Attachments" },
    { num: 4, ar: "الخصوصية والموافقة", en: "Privacy & Consent" },
  ];

  // Confirmation View after successful submission
  if (submittedStory) {
    return (
      <div className="wesal-container py-16 max-w-2xl">
        <div className="wesal-card p-8 sm:p-10 text-center border-wesal-palm/40">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-wesal-palm/15 text-wesal-palm">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-extrabold text-wesal-petrol-deep">
            {submittedStory.status === "DRAFT"
              ? locale === "ar"
                ? "تم حفظ قصتك كمسودة بنجاح"
                : "Story Draft Saved Successfully"
              : locale === "ar"
                ? "تم استلام قصتك بنجاح في وِصال!"
                : "Your Story Has Been Submitted to WESAL!"}
          </h1>
          <p className="mt-2 text-sm text-wesal-charcoal-muted">
            {submittedStory.title}
          </p>

          <div className="mt-6 rounded-2xl border border-wesal-gold/60 bg-wesal-ivory p-5">
            <p className="text-xs font-bold text-wesal-charcoal-muted">
              {locale === "ar" ? "رمز تتبع القصة الفريد" : "Unique Story Tracking ID"}
            </p>
            <div className="mt-1 font-mono text-2xl font-extrabold tracking-wider text-wesal-petrol" dir="ltr">
              {submittedStory.trackingCode}
            </div>
            <p className="mt-2 text-xs text-wesal-charcoal-muted">
              {locale === "ar"
                ? "احتفظ بهذا الرمز لمتابعة مراحل المراجعة والترشيح للصحفيين الموثقين من لوحة التحكم."
                : "Use this tracking ID to follow moderation, journalist matching, and investigation milestones."}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard/citizen" className="wesal-btn-primary px-6 py-3">
              {locale === "ar" ? "الانتقال إلى لوحة صاحب القصة" : "Go to Citizen Dashboard"}
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmittedStory(null);
                setTitle("");
                setDetailedDescription("");
                setUploads([]);
                setStep(2);
                setPreviewMode(false);
              }}
              className="wesal-btn-outline px-6 py-3"
            >
              {locale === "ar" ? "إرسال قصة أخرى" : "Submit Another Story"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="wesal-container py-10 sm:py-14">
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Left/Right Editorial Visual Card (inspired by WESAL notebook mockup) */}
        <div className="lg:col-span-4 space-y-5">
          <div className="wesal-card overflow-hidden border-wesal-gold/60">
            <div className="relative aspect-[4/3] w-full">
              <img
                src="/images/story-desk.jpg"
                alt="احكِ حكايتك في وِصال"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-wesal-petrol-deep/85 via-wesal-petrol-deep/20 to-transparent" />
              <div className="absolute bottom-4 inset-x-4 text-white">
                <span className="inline-block rounded-full bg-wesal-orange px-3 py-0.5 text-[11px] font-extrabold text-wesal-charcoal">
                  {locale === "ar" ? "صوت قنا .. يصل" : "Qena's Voice .. Heard"}
                </span>
                <h2 className="mt-2 font-display text-2xl font-extrabold">
                  {locale === "ar" ? "قصتك قد تصنع فرقاً.." : "Your Story Can Make a Difference.."}
                </h2>
              </div>
            </div>
            <div className="p-5 space-y-3 text-xs leading-relaxed text-wesal-charcoal-muted">
              <div className="flex items-start gap-2.5">
                <Lock className="h-4 w-4 shrink-0 text-wesal-palm mt-0.5" />
                <p>
                  {locale === "ar"
                    ? "بياناتك الشخصية ورقم هاتفك محمية بالكامل ولا تظهر أبداً في الصفحات العامة."
                    : "Your personal contact info is strictly protected and never shown publicly."}
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-wesal-petrol mt-0.5" />
                <p>
                  {locale === "ar"
                    ? "كل قصة تمر بمراجعة فريق وِصال قبل ترشيحها حصراً للصحفيين الموثقين في محافظة قنا."
                    : "Every submission is reviewed by WESAL moderators before matching verified Qena journalists."}
                </p>
              </div>
            </div>
          </div>

          {/* Stepper Overview */}
          <div className="wesal-card p-5">
            <h3 className="text-xs font-bold text-wesal-charcoal-muted mb-3">
              {locale === "ar" ? "مراحل إرسال القصة" : "Submission Steps"}
            </h3>
            <div className="space-y-2">
              {stepLabels.map((s) => {
                const active = step === s.num && !previewMode;
                const done = step > s.num;
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => {
                      setPreviewMode(false);
                      setStep(s.num);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-xs font-bold transition-all ${
                      active
                        ? "bg-wesal-petrol text-white"
                        : done
                          ? "bg-wesal-palm/10 text-wesal-palm-dark"
                          : "bg-wesal-ivory text-wesal-charcoal-muted hover:bg-wesal-ivory-warm"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                        active
                          ? "bg-white text-wesal-petrol"
                          : done
                            ? "bg-wesal-palm text-white"
                            : "bg-white border border-wesal-border"
                      }`}
                    >
                      {s.num}
                    </span>
                    <span>{locale === "ar" ? s.ar : s.en}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Multi-Step Interactive Form */}
        <div className="lg:col-span-8 wesal-card p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-wesal-border pb-5">
            <div>
              <h1 className="font-display text-2xl font-extrabold text-wesal-petrol-deep">
                {locale === "ar" ? "احكِ حكايتك" : "Tell Your Story"}
              </h1>
              <p className="mt-1 text-xs text-wesal-charcoal-muted">
                {locale === "ar"
                  ? "شاركنا قصتك أو قضيتك في محافظة قنا لنصل بها إلى الصحفي الموثق المناسب"
                  : "Share your local Qena story safely with our verified journalism network"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewMode((v) => !v)}
                className="wesal-btn-outline py-2 px-3 text-xs"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>
                  {previewMode
                    ? locale === "ar"
                      ? "العودة للتعديل"
                      : "Back to Edit"
                    : locale === "ar"
                      ? "معاينة قبل الإرسال"
                      : "Preview"}
                </span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-800">
              {errorMsg}
            </div>
          )}

          {previewMode ? (
            <div className="mt-6 space-y-5">
              <div className="rounded-2xl border border-wesal-gold/60 bg-wesal-ivory p-6 space-y-4">
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-wesal-petrol px-3 py-1 font-bold text-white">
                    {locale === "ar" ? selectedCategory?.nameAr : selectedCategory?.nameEn}
                  </span>
                  <span className="rounded-full bg-white border border-wesal-border px-3 py-1 font-semibold">
                    {locale === "ar" ? selectedArea?.nameAr : selectedArea?.nameEn}
                    {village ? ` — ${village}` : ""}
                  </span>
                  {requestConfidentiality && (
                    <span className="rounded-full bg-wesal-palm/15 px-3 py-1 font-bold text-wesal-palm-dark">
                      {locale === "ar" ? "طلب سرية الهوية مفعّل" : "Confidential Identity Requested"}
                    </span>
                  )}
                </div>

                <h2 className="font-display text-xl font-extrabold text-wesal-charcoal">
                  {title || (locale === "ar" ? "(بدون عنوان بعد)" : "(Untitled)")}
                </h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-wesal-charcoal/90">
                  {detailedDescription || "—"}
                </p>

                {relatedLocation && (
                  <p className="text-xs text-wesal-charcoal-muted">
                    <strong>{locale === "ar" ? "الموقع المرتبط (خاص):" : "Related Location (Private):"}</strong>{" "}
                    {relatedLocation}
                  </p>
                )}

                <p className="text-xs text-wesal-charcoal-muted">
                  <strong>{locale === "ar" ? "عدد المرفقات:" : "Attachments:"}</strong> {uploads.length}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setPreviewMode(false)}
                  className="wesal-btn-outline"
                >
                  {locale === "ar" ? "تعديل البيانات" : "Edit Submission"}
                </button>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSubmit(true)}
                    className="wesal-btn-outline"
                  >
                    <Save className="h-4 w-4" />
                    <span>{locale === "ar" ? "حفظ كمسودة" : "Save as Draft"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSubmit(false)}
                    className="wesal-btn-primary"
                  >
                    <Send className="h-4 w-4" />
                    <span>{locale === "ar" ? "إرسال القصة نهائياً" : "Submit Story"}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {/* STEP 1: PERSONAL INFORMATION */}
              {step === 1 && (
                <div className="space-y-4">
                  <h2 className="font-display text-lg font-bold text-wesal-petrol">
                    {locale === "ar" ? "1. البيانات الشخصية" : "1. Personal Information"}
                  </h2>

                  {user ? (
                    <div className="rounded-xl border border-wesal-palm/30 bg-emerald-50/70 p-4 text-sm text-emerald-950">
                      <p className="font-bold">
                        {locale === "ar"
                          ? `أنت مسجل الدخول باسم: ${user.fullName}`
                          : `Signed in as: ${user.fullName}`}
                      </p>
                      <p className="mt-1 text-xs opacity-80">
                        {user.email} {user.phone ? `• ${user.phone}` : ""}
                      </p>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs text-wesal-charcoal-muted">
                        {locale === "ar"
                          ? "سننشئ لك حساب مواطن آمناً تلقائياً لتتمكن من متابعة قصتك والتواصل مع الصحفيين. لديك حساب بالفعل؟ "
                          : "We'll create your secure citizen account so you can track your story. Already registered? "}
                        <Link href="/auth/login" className="font-bold text-wesal-petrol underline">
                          {locale === "ar" ? "تسجيل الدخول" : "Sign In"}
                        </Link>
                      </p>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="wesal-label">
                            {locale === "ar" ? "الاسم بالكامل *" : "Full Name *"}
                          </label>
                          <input
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className="wesal-input"
                            placeholder={locale === "ar" ? "مثال: محمد أحمد القناوي" : "Full legal or pen name"}
                            required
                          />
                        </div>
                        <div>
                          <label className="wesal-label">
                            {locale === "ar" ? "رقم الهاتف *" : "Phone Number *"}
                          </label>
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="wesal-input"
                            placeholder="01XXXXXXXXX"
                          />
                        </div>
                        <div>
                          <label className="wesal-label">
                            {locale === "ar" ? "البريد الإلكتروني *" : "Email Address *"}
                          </label>
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="wesal-input"
                            placeholder="name@example.com"
                            required
                          />
                        </div>
                        <div>
                          <label className="wesal-label">
                            {locale === "ar" ? "كلمة المرور لحسابك (8 أحرف+) *" : "Account Password (8+ chars) *"}
                          </label>
                          <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="wesal-input"
                            placeholder="••••••••"
                            required
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* STEP 2: STORY INFORMATION */}
              {step === 2 && (
                <div className="space-y-4">
                  <h2 className="font-display text-lg font-bold text-wesal-petrol">
                    {locale === "ar" ? "2. تفاصيل القصة والموقع في قنا" : "2. Story Details & Qena Location"}
                  </h2>

                  <div>
                    <label className="wesal-label">
                      {locale === "ar" ? "عنوان القصة أو القضية *" : "Story Title *"}
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="wesal-input"
                      placeholder={
                        locale === "ar"
                          ? "اكتب عنواناً واضحاً يعبّر عن جوهر القصة..."
                          : "Write a clear headline describing your story..."
                      }
                      required
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="wesal-label">
                        {locale === "ar" ? "تصنيف القصة *" : "Story Category *"}
                      </label>
                      <select
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        className="wesal-input"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {locale === "ar" ? c.nameAr : c.nameEn}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="wesal-label">
                        {locale === "ar" ? "مركز محافظة قنا *" : "Qena Governorate District *"}
                      </label>
                      <select
                        value={areaId}
                        onChange={(e) => {
                          setAreaId(e.target.value);
                          setVillage("");
                        }}
                        className="wesal-input"
                      >
                        {areas.map((a) => (
                          <option key={a.id} value={a.id}>
                            {locale === "ar" ? a.nameAr : a.nameEn}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="wesal-label">
                        {locale === "ar" ? "القرية أو الحي" : "Village or Neighborhood"}
                      </label>
                      <input
                        type="text"
                        list="qena-villages-list"
                        value={village}
                        onChange={(e) => setVillage(e.target.value)}
                        className="wesal-input"
                        placeholder={locale === "ar" ? "اختر أو اكتب اسم القرية / الحي" : "Select or type village"}
                      />
                      <datalist id="qena-villages-list">
                        {selectedArea?.villages.map((v) => (
                          <option key={v.id} value={locale === "ar" ? v.nameAr : v.nameEn} />
                        ))}
                      </datalist>
                    </div>

                    <div>
                      <label className="wesal-label">
                        {locale === "ar" ? "الموقع المرتبط (خاص — لا يُنشر علناً)" : "Related Location (Private)"}
                      </label>
                      <input
                        type="text"
                        value={relatedLocation}
                        onChange={(e) => setRelatedLocation(e.target.value)}
                        className="wesal-input"
                        placeholder={locale === "ar" ? "مثال: الوحدة الصحية / المدرسة / الشارع" : "Specific institution or landmark"}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="wesal-label">
                      {locale === "ar" ? "الوصف التفصيلي للقصة *" : "Detailed Story Description *"}
                    </label>
                    <textarea
                      rows={6}
                      value={detailedDescription}
                      onChange={(e) => setDetailedDescription(e.target.value)}
                      className="wesal-input"
                      placeholder={
                        locale === "ar"
                          ? "اشرح القصة بوضوح: ما الذي حدث؟ متى؟ من المتأثرون؟ وما الأدلة أو التفاصيل التي تساعد الصحفي على التحقيق؟"
                          : "Describe what happened, when, who is affected, and any facts that help a journalist investigate."
                      }
                      required
                    />
                    <p className="mt-1 text-[11px] text-wesal-charcoal-muted">
                      {detailedDescription.length} {locale === "ar" ? "حرف" : "characters"}
                    </p>
                  </div>
                </div>
              )}

              {/* STEP 3: ATTACHMENTS */}
              {step === 3 && (
                <div className="space-y-4">
                  <h2 className="font-display text-lg font-bold text-wesal-petrol">
                    {locale === "ar" ? "3. المرفقات والأدلة الداعمة" : "3. Attachments & Supporting Evidence"}
                  </h2>
                  <p className="text-xs text-wesal-charcoal-muted">
                    {locale === "ar"
                      ? "ارفع صوراً أو مقاطع فيديو قصيرة أو مستندات (PDF/Word). تُخزّن كافة المرفقات في مساحة خاصة محمية ولا تظهر للجمهور."
                      : "Upload photos, short videos, or PDF/DOCX evidence. All files are stored privately and never exposed publicly."}
                  </p>

                  <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-wesal-gold/80 bg-wesal-ivory p-8 text-center cursor-pointer hover:border-wesal-petrol transition-colors">
                    <Upload className="h-8 w-8 text-wesal-petrol" />
                    <span className="mt-3 text-sm font-bold text-wesal-charcoal">
                      {uploading
                        ? locale === "ar"
                          ? "جارٍ الرفع الآمن..."
                          : "Uploading securely..."
                        : locale === "ar"
                          ? "اضغط لاختيار صور أو فيديوهات أو مستندات"
                          : "Click to upload photos, videos, or documents"}
                    </span>
                    <span className="mt-1 text-xs text-wesal-charcoal-muted">
                      JPG, PNG, WEBP, MP4, PDF, DOCX (Max 15 MB)
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/*,video/mp4,video/webm,.pdf,.doc,.docx,.txt"
                      onChange={handleFileUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>

                  {!user && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                      {locale === "ar"
                        ? "ملاحظة: بما أنك لم تسجل الدخول بعد، يمكنك إرسال القصة أولاً (سيتم إنشاء حسابك تلقائياً) ثم إرفاق الملفات مباشرة من لوحة صاحب القصة."
                        : "Note: Because you are registering inline, you can submit first and attach files directly from your Citizen Dashboard."}
                    </div>
                  )}

                  {uploads.length > 0 && (
                    <div className="space-y-2">
                      {uploads.map((file) => (
                        <div
                          key={file.id}
                          className="flex items-center justify-between rounded-xl border border-wesal-border bg-white px-4 py-2.5 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Paperclip className="h-4 w-4 shrink-0 text-wesal-petrol" />
                            <span className="truncate font-semibold">{file.originalName}</span>
                            <span className="text-wesal-charcoal-muted">
                              ({Math.max(1, Math.round(file.fileSize / 1024))} KB)
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setUploads((prev) => prev.filter((u) => u.id !== file.id))}
                            className="text-red-600 hover:text-red-800"
                            aria-label="Remove file"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* STEP 4: PRIVACY & CONSENT */}
              {step === 4 && (
                <div className="space-y-4">
                  <h2 className="font-display text-lg font-bold text-wesal-petrol">
                    {locale === "ar" ? "4. إعدادات الخصوصية والتعهد" : "4. Privacy Controls & Consent"}
                  </h2>

                  <div className="space-y-3">
                    <label className="flex items-start gap-3 rounded-xl border border-wesal-border bg-wesal-ivory p-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={allowJournalistContact}
                        onChange={(e) => setAllowJournalistContact(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-wesal-petrol"
                      />
                      <div className="text-sm">
                        <span className="font-bold text-wesal-charcoal">
                          {locale === "ar"
                            ? "السماح للصحفيين الموثقين بإرسال طلبات تواصل حول القصة"
                            : "Allow verified journalists to send contact requests"}
                        </span>
                        <p className="text-xs text-wesal-charcoal-muted mt-0.5">
                          {locale === "ar"
                            ? "تبقى بياناتك محجوبة حتى توافق بنفسك على طلب الصحفي."
                            : "Your details stay hidden until you explicitly approve a journalist's request."}
                        </p>
                      </div>
                    </label>

                    <label className="flex items-start gap-3 rounded-xl border border-wesal-border bg-wesal-ivory p-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={requestConfidentiality}
                        onChange={(e) => setRequestConfidentiality(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-wesal-petrol"
                      />
                      <div className="text-sm">
                        <span className="font-bold text-wesal-charcoal">
                          {locale === "ar"
                            ? "طلب سرية الهوية وعدم نشر اسمي في التحقيق"
                            : "Request full identity confidentiality"}
                        </span>
                        <p className="text-xs text-wesal-charcoal-muted mt-0.5">
                          {locale === "ar"
                            ? "يُشار إليك كـ «مصدر محمي الهوية» أمام الصحفيين وفي حال النشر."
                            : "Your real identity will be masked as a protected source."}
                        </p>
                      </div>
                    </label>

                    <label className="flex items-start gap-3 rounded-xl border border-wesal-petrol/25 bg-white p-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={agreedPrivacy}
                        onChange={(e) => setAgreedPrivacy(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-wesal-petrol"
                      />
                      <span className="text-sm font-semibold text-wesal-charcoal">
                        {locale === "ar" ? "أوافق على " : "I agree to the "}
                        <Link href="/privacy" className="text-wesal-petrol underline">
                          {locale === "ar" ? "سياسة الخصوصية" : "Privacy Policy"}
                        </Link>{" "}
                        {locale === "ar" ? "و" : "and "}
                        <Link href="/terms" className="text-wesal-petrol underline">
                          {locale === "ar" ? "الشروط والأحكام" : "Terms of Service"}
                        </Link>{" "}
                        *
                      </span>
                    </label>

                    <label className="flex items-start gap-3 rounded-xl border border-wesal-petrol/25 bg-white p-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={confirmedAccuracy}
                        onChange={(e) => setConfirmedAccuracy(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-wesal-petrol"
                      />
                      <span className="text-sm font-semibold text-wesal-charcoal">
                        {locale === "ar"
                          ? "أقرّ بأن المعلومات المقدمة صحيحة على حد علمي ولا تتضمن افتراءً أو انتهاكاً لخصوصية الآخرين *"
                          : "I confirm the submitted information is accurate to the best of my knowledge *"}
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {/* Navigation & Submit Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-wesal-border pt-6">
                <div className="flex gap-2">
                  {step > 1 && (
                    <button
                      type="button"
                      onClick={() => setStep((s) => s - 1)}
                      className="wesal-btn-outline"
                    >
                      {locale === "ar" ? "الخطوة السابقة" : "Previous"}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSubmit(true)}
                    className="wesal-btn-outline text-xs"
                  >
                    <Save className="h-4 w-4" />
                    <span>{locale === "ar" ? "حفظ كمسودة" : "Save Draft"}</span>
                  </button>
                </div>

                <div className="flex gap-2">
                  {step < 4 ? (
                    <button
                      type="button"
                      onClick={() => setStep((s) => s + 1)}
                      className="wesal-btn-primary"
                    >
                      {locale === "ar" ? "الخطوة التالية" : "Next Step"}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setPreviewMode(true)}
                        className="wesal-btn-outline"
                      >
                        <FileText className="h-4 w-4" />
                        <span>{locale === "ar" ? "معاينة" : "Preview"}</span>
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleSubmit(false)}
                        className="wesal-btn-primary"
                      >
                        <Send className="h-4 w-4" />
                        <span>
                          {submitting
                            ? locale === "ar"
                              ? "جارٍ الإرسال..."
                              : "Submitting..."
                            : locale === "ar"
                              ? "إرسال القصة الآن"
                              : "Submit Story"}
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
