"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  FileCheck,
  Plus,
  ShieldCheck,
  Sliders,
  Trash2,
  Upload,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { NileWaveDivider } from "@/components/NileWaveDivider";

interface CategoryItem {
  id: string;
  nameAr: string;
  nameEn: string;
}

interface AreaItem {
  id: string;
  nameAr: string;
  nameEn: string;
}

export default function JournalistRegistrationPage() {
  const { locale, user, refreshAuth, notify } = useApp();
  const router = useRouter();

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [areas, setAreas] = useState<AreaItem[]>([]);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [mediaOrganization, setMediaOrganization] = useState("");
  const [professionalTitle, setProfessionalTitle] = useState("");
  const [syndicateNumber, setSyndicateNumber] = useState("");
  const [yearsOfExperience, setYearsOfExperience] = useState("3");
  const [credentialsSummary, setCredentialsSummary] = useState("");
  const [bio, setBio] = useState("");
  const [keywords, setKeywords] = useState("");
  const [portfolioLinks, setPortfolioLinks] = useState<Array<{ title: string; url: string }>>([
    { title: "", url: "" },
  ]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [docType, setDocType] = useState("SYNDICATE_CARD");
  const [verificationFile, setVerificationFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successDone, setSuccessDone] = useState(false);

  useEffect(() => {
    fetch("/api/meta")
      .then((r) => r.json())
      .then((d) => {
        setCategories(d.categories ?? []);
        setAreas(d.areas ?? []);
      })
      .catch(() => {});
  }, []);

  const toggleItem = (id: string, list: string[], setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (selectedCategories.length === 0 || selectedAreas.length === 0) {
      setErrorMsg(
        locale === "ar"
          ? "يرجى اختيار تخصص صحفي واحد ومركز تغطية واحد على الأقل داخل محافظة قنا."
          : "Please select at least one journalism specialty and one Qena coverage district."
      );
      return;
    }

    setSubmitting(true);
    try {
      const validLinks = portfolioLinks.filter((l) => l.title.trim() && l.url.trim().startsWith("http"));

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "JOURNALIST",
          fullName,
          email,
          phone,
          password,
          mediaOrganization,
          professionalTitle,
          syndicateNumber: syndicateNumber || undefined,
          yearsOfExperience: Number(yearsOfExperience) || 0,
          credentialsSummary: credentialsSummary || undefined,
          bio: bio || undefined,
          keywords: keywords || undefined,
          portfolioLinks: validLinks,
          specialtyCategoryIds: selectedCategories,
          coverageAreaIds: selectedAreas,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(locale === "ar" ? data.errorAr || data.error : data.error);
        return;
      }

      // Upload verification document privately right after account creation!
      if (verificationFile) {
        const fd = new FormData();
        fd.append("file", verificationFile);
        fd.append("purpose", "verification");
        fd.append("documentType", docType);
        await fetch("/api/uploads", { method: "POST", body: fd });
      }

      await refreshAuth();
      setSuccessDone(true);
      notify(
        locale === "ar"
          ? "تم تسجيل طلب انضمامك بنجاح وإرساله للجنة التوثيق!"
          : "Journalist application submitted for administrative verification!",
        "success"
      );
    } catch {
      setErrorMsg(locale === "ar" ? "حدث خطأ أثناء التسجيل." : "Network error during registration.");
    } finally {
      setSubmitting(false);
    }
  };

  if (successDone) {
    return (
      <div className="wesal-container py-16 max-w-2xl">
        <div className="wesal-card p-8 sm:p-10 text-center border-wesal-petrol/40">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-wesal-petrol/15 text-wesal-petrol">
            <FileCheck className="h-9 w-9" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-extrabold text-wesal-petrol-deep">
            {locale === "ar"
              ? "تم استلام طلب توثيق حسابك الصحفي"
              : "Journalist Application Received"}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-wesal-charcoal-muted">
            {locale === "ar"
              ? "حالة حسابك الآن «قيد المراجعة الإدارية». التوثيق في وِصال مجاني بالكامل وتقوم به لجنة التحرير لضمان مصداقية الشبكة. ستصلك إشعارات فور اعتماد حسابك."
              : "Your account is currently awaiting admin verification. Verification on WESAL is 100% free and manually reviewed by administrators."}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => router.push("/dashboard/journalist")}
              className="wesal-btn-primary px-6 py-3"
            >
              {locale === "ar" ? "الانتقال إلى لوحة الصحفي" : "Open Journalist Dashboard"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Broadcast Editorial Hero Banner */}
      <section className="relative overflow-hidden bg-wesal-petrol-deep text-white pt-12 pb-0">
        <div className="absolute inset-0 opacity-30">
          <img
            src="/images/journalist-mic.jpg"
            alt="اكتشف قصتك القادمة"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-l from-wesal-petrol-deep via-wesal-petrol-deep/85 to-wesal-petrol/75" />

        <div className="wesal-container relative z-10 pb-12">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-wesal-orange/20 border border-wesal-orange/40 px-3.5 py-1 text-xs font-bold text-wesal-gold-light">
              <ShieldCheck className="h-4 w-4 text-wesal-orange" />
              {locale === "ar" ? "توثيق مجاني ومعتمد إدارياً" : "Free Admin-Verified Journalism Network"}
            </span>
            <h1 className="mt-4 font-display text-3xl font-extrabold sm:text-4xl">
              {locale === "ar" ? "اكتشف قصتك القادمة في محافظة قنا" : "Discover Your Next Qena Story"}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-wesal-ivory/85 sm:text-base">
              {locale === "ar"
                ? "مساحة مهنية مخصصة للصحفيين الموثقين لاستقبال القصص المطابقة لاهتماماتك ونطاق تغطيتك والتواصل الآمن مع المصادر المحلية."
                : "A dedicated investigative hub for verified local journalists to receive smart story leads and collaborate safely with Qena citizens."}
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                { icon: ShieldCheck, ar: "توثيق رسمي مجاني", en: "Official Free Verification" },
                { icon: Sliders, ar: "مطابقة ذكية حسب المركز", en: "Smart District Matching" },
                { icon: Bell, ar: "تنبيهات فورية للقصص", en: "Instant Lead Alerts" },
              ].map((b, i) => {
                const Icon = b.icon;
                return (
                  <div
                    key={i}
                    className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-bold backdrop-blur-sm"
                  >
                    <Icon className="h-4 w-4 text-wesal-orange shrink-0" />
                    <span>{locale === "ar" ? b.ar : b.en}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <NileWaveDivider bottomFill="#F8F5ED" />
      </section>

      {/* Registration Form */}
      <section className="wesal-container py-12 max-w-4xl">
        {user?.role === "JOURNALIST" && (
          <div className="mb-6 rounded-2xl border border-wesal-petrol/30 bg-teal-50 p-4 text-sm text-wesal-petrol-deep flex flex-wrap items-center justify-between gap-3">
            <span>
              {locale === "ar"
                ? "أنت مسجل بالفعل كصحفي في منصة وِصال."
                : "You are already signed in with a journalist account."}
            </span>
            <Link href="/dashboard/journalist" className="wesal-btn-primary text-xs py-2">
              {locale === "ar" ? "الانتقال للوحة الصحفي" : "Go to Dashboard"}
            </Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="wesal-card p-6 sm:p-8 space-y-7">
          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-800">
              {errorMsg}
            </div>
          )}

          {/* Section 1: Account Credentials */}
          <div className="space-y-4">
            <h2 className="font-display text-lg font-extrabold text-wesal-petrol border-b border-wesal-border pb-2">
              {locale === "ar" ? "1. البيانات الأساسية وبيانات الدخول" : "1. Account & Contact Details"}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="wesal-label">{locale === "ar" ? "الاسم بالكامل *" : "Full Name *"}</label>
                <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="wesal-input" />
              </div>
              <div>
                <label className="wesal-label">{locale === "ar" ? "البريد الإلكتروني المهني *" : "Email *"}</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="wesal-input" />
              </div>
              <div>
                <label className="wesal-label">{locale === "ar" ? "رقم الهاتف *" : "Phone *"}</label>
                <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className="wesal-input" placeholder="01XXXXXXXXX" />
              </div>
              <div>
                <label className="wesal-label">{locale === "ar" ? "كلمة المرور (8 أحرف+) *" : "Password (8+ chars) *"}</label>
                <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="wesal-input" />
              </div>
            </div>
          </div>

          {/* Section 2: Professional Credentials */}
          <div className="space-y-4">
            <h2 className="font-display text-lg font-extrabold text-wesal-petrol border-b border-wesal-border pb-2">
              {locale === "ar" ? "2. الهوية المهنية والمؤسسة الإعلامية" : "2. Professional Credentials"}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="wesal-label">{locale === "ar" ? "المؤسسة الإعلامية *" : "Media Organization *"}</label>
                <input type="text" required value={mediaOrganization} onChange={(e) => setMediaOrganization(e.target.value)} className="wesal-input" placeholder={locale === "ar" ? "مثال: جريدة / موقع / إذاعة..." : "Newspaper, outlet, or broadcast"} />
              </div>
              <div>
                <label className="wesal-label">{locale === "ar" ? "المسمى المهني *" : "Professional Title *"}</label>
                <input type="text" required value={professionalTitle} onChange={(e) => setProfessionalTitle(e.target.value)} className="wesal-input" placeholder={locale === "ar" ? "مثال: محرر تحقيقات محلية" : "e.g. Investigative Reporter"} />
              </div>
              <div>
                <label className="wesal-label">{locale === "ar" ? "رقم عضوية نقابة الصحفيين (إن وجد)" : "Syndicate Membership # (Optional)"}</label>
                <input type="text" value={syndicateNumber} onChange={(e) => setSyndicateNumber(e.target.value)} className="wesal-input" />
              </div>
              <div>
                <label className="wesal-label">{locale === "ar" ? "سنوات الخبرة" : "Years of Experience"}</label>
                <input type="number" min={0} max={60} value={yearsOfExperience} onChange={(e) => setYearsOfExperience(e.target.value)} className="wesal-input" />
              </div>
            </div>

            <div>
              <label className="wesal-label">{locale === "ar" ? "النبذة المهنية (تظهر في دليل الصحفيين بعد التوثيق)" : "Public Journalist Biography"}</label>
              <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="wesal-input" />
            </div>

            <div>
              <label className="wesal-label">{locale === "ar" ? "ملخص المؤهلات وجهة الاعتماد" : "Credentials Summary"}</label>
              <textarea rows={2} value={credentialsSummary} onChange={(e) => setCredentialsSummary(e.target.value)} className="wesal-input" />
            </div>

            {/* Portfolio Links */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="wesal-label mb-0">{locale === "ar" ? "روابط أعمال صحفية سابقة" : "Previous Published Work Links"}</label>
                <button
                  type="button"
                  onClick={() => setPortfolioLinks((p) => [...p, { title: "", url: "" }])}
                  className="inline-flex items-center gap-1 text-xs font-bold text-wesal-petrol"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{locale === "ar" ? "إضافة رابط" : "Add Link"}</span>
                </button>
              </div>
              <div className="space-y-2">
                {portfolioLinks.map((item, idx) => (
                  <div key={idx} className="grid gap-2 sm:grid-cols-12">
                    <input
                      type="text"
                      placeholder={locale === "ar" ? "عنوان العمل" : "Article Title"}
                      value={item.title}
                      onChange={(e) => {
                        const copy = [...portfolioLinks];
                        copy[idx].title = e.target.value;
                        setPortfolioLinks(copy);
                      }}
                      className="wesal-input sm:col-span-5"
                    />
                    <input
                      type="url"
                      placeholder="https://..."
                      value={item.url}
                      onChange={(e) => {
                        const copy = [...portfolioLinks];
                        copy[idx].url = e.target.value;
                        setPortfolioLinks(copy);
                      }}
                      className="wesal-input sm:col-span-6"
                    />
                    {portfolioLinks.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setPortfolioLinks((p) => p.filter((_, i) => i !== idx))}
                        className="flex items-center justify-center rounded-xl border border-red-200 text-red-600 sm:col-span-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 3: Specialties & Qena Coverage Areas (Feeds Smart Matching!) */}
          <div className="space-y-4">
            <h2 className="font-display text-lg font-extrabold text-wesal-petrol border-b border-wesal-border pb-2">
              {locale === "ar" ? "3. التخصصات الصحفية ومراكز التغطية في قنا *" : "3. Specialties & Qena Coverage Districts *"}
            </h2>

            <div>
              <p className="wesal-label">{locale === "ar" ? "التخصصات الصحفية:" : "Journalism Specialties:"}</p>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const active = selectedCategories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleItem(cat.id, selectedCategories, setSelectedCategories)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                        active
                          ? "border-wesal-petrol bg-wesal-petrol text-white"
                          : "border-wesal-border bg-wesal-ivory text-wesal-charcoal hover:border-wesal-gold"
                      }`}
                    >
                      {locale === "ar" ? cat.nameAr : cat.nameEn}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="wesal-label">{locale === "ar" ? "نطاق التغطية الجغرافية (مراكز محافظة قنا):" : "Qena Coverage Areas:"}</p>
              <div className="flex flex-wrap gap-2">
                {areas.map((area) => {
                  const active = selectedAreas.includes(area.id);
                  return (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => toggleItem(area.id, selectedAreas, setSelectedAreas)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                        active
                          ? "border-wesal-palm bg-wesal-palm text-white"
                          : "border-wesal-border bg-wesal-ivory text-wesal-charcoal hover:border-wesal-gold"
                      }`}
                    >
                      {locale === "ar" ? area.nameAr : area.nameEn}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="wesal-label">
                {locale === "ar" ? "كلمات مفتاحية لنظام المطابقة الذكية (مفصولة بفاصلة)" : "Smart Matching Keywords (comma separated)"}
              </label>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                className="wesal-input"
                placeholder={locale === "ar" ? "مثال: مستشفى، مياه شرب، مدارس، قصب السكر، ريادة أعمال" : "e.g. hospital, education, Nile, water"}
              />
            </div>
          </div>

          {/* Section 4: Verification Proof Document */}
          <div className="space-y-4">
            <h2 className="font-display text-lg font-extrabold text-wesal-petrol border-b border-wesal-border pb-2">
              {locale === "ar" ? "4. مستندات التوثيق المهني (تُحفظ بسرية تامة)" : "4. Private Verification Documents"}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="wesal-label">{locale === "ar" ? "نوع المستند" : "Document Type"}</label>
                <select value={docType} onChange={(e) => setDocType(e.target.value)} className="wesal-input">
                  <option value="SYNDICATE_CARD">{locale === "ar" ? "كارنيه نقابة الصحفيين" : "Journalists Syndicate Membership Card"}</option>
                  <option value="PRESS_ID">{locale === "ar" ? "بطاقة صحفية معتمدة" : "Official Press ID"}</option>
                  <option value="INSTITUTION_LETTER">{locale === "ar" ? "خطاب اعتماد من مؤسسة إعلامية" : "Media Institution Letter"}</option>
                  <option value="GOVERNORATE_CERT">{locale === "ar" ? "إفادة توثيق معتمدة بمحافظة قنا" : "Governorate Verification Document"}</option>
                </select>
              </div>
              <div>
                <label className="wesal-label">{locale === "ar" ? "ملف إثبات الصفة الصحفية (PDF / صورة)" : "Upload Proof (PDF / Image)"}</label>
                <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-wesal-petrol/50 bg-wesal-ivory px-4 py-2.5 text-xs font-bold text-wesal-petrol cursor-pointer hover:bg-wesal-ivory-warm">
                  <Upload className="h-4 w-4" />
                  <span className="truncate">
                    {verificationFile
                      ? verificationFile.name
                      : locale === "ar"
                        ? "اختر ملف المستند"
                        : "Select verification file"}
                  </span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => setVerificationFile(e.target.files?.[0] ?? null)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-xl border border-wesal-palm/30 bg-emerald-50/70 p-4 text-xs leading-relaxed text-emerald-950 flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-wesal-palm mt-0.5" />
              <span>
                {locale === "ar"
                  ? "يُراجع طلب التوثيق يدوياً بواسطة إدارة وِصال ولا يُمنح تلقائياً مقابل أي اشتراك مالي. لا يمكن الوصول لميزات الصحفيين الحصرية إلا بعد التوثيق."
                  : "Verification is manually performed by WESAL admins and is never automatically granted after payment. Journalist-only features unlock upon verification."}
              </span>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="wesal-btn-primary w-full py-3.5 text-base">
            {submitting
              ? locale === "ar"
                ? "جارٍ إرسال طلب الانضمام..."
                : "Submitting Application..."
              : locale === "ar"
                ? "سجّل الآن لبدء إجراءات التوثيق"
                : "Submit Journalist Application"}
          </button>
        </form>
      </section>
    </div>
  );
}
