"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PenTool, UserPlus } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { WesalLogo } from "@/components/WesalLogo";

export default function RegisterPage() {
  const { locale, t, refreshAuth, notify } = useApp();
  const router = useRouter();

  const [areas, setAreas] = useState<Array<{ id: string; nameAr: string; nameEn: string }>>([]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [areaId, setAreaId] = useState("");
  const [village, setVillage] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [devVerifyUrl, setDevVerifyUrl] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/meta")
      .then((r) => r.json())
      .then((d) => {
        setAreas(d.areas ?? []);
        if (d.areas?.[0]) setAreaId(d.areas[0].id);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "CITIZEN",
          fullName,
          email,
          phone,
          password,
          areaId,
          village,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(locale === "ar" ? data.errorAr || data.error : data.error);
        return;
      }
      await refreshAuth();
      notify(locale === "ar" ? "تم إنشاء حسابك في وِصال بنجاح!" : "Account created successfully!", "success");
      if (data.emailVerification?.devVerifyUrl) {
        setDevVerifyUrl(data.emailVerification.devVerifyUrl);
      } else {
        router.push("/dashboard/citizen");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="wesal-container py-12 max-w-lg">
      <div className="wesal-card p-7 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center">
          <WesalLogo locale={locale} size="md" />
          <h1 className="mt-4 font-display text-2xl font-extrabold text-wesal-petrol-deep">
            {t.auth.registerTitle}
          </h1>
          <p className="mt-1 text-xs text-wesal-charcoal-muted">{t.auth.registerSubtitle}</p>
        </div>

        {/* Journalist shortcut banner */}
        <Link
          href="/journalists/register"
          className="flex items-center justify-between rounded-xl border border-wesal-petrol/30 bg-teal-50/70 p-3.5 text-xs hover:bg-teal-50"
        >
          <div className="flex items-center gap-2.5">
            <PenTool className="h-4 w-4 text-wesal-petrol" />
            <span className="font-bold text-wesal-petrol-deep">
              {locale === "ar" ? "هل أنت صحفي محلي وتريد التقديم للتوثيق؟" : "Are you a local journalist applying for verification?"}
            </span>
          </div>
          <span className="font-extrabold text-wesal-petrol underline">
            {locale === "ar" ? "سجّل من هنا" : "Apply Here"}
          </span>
        </Link>

        {devVerifyUrl ? (
          <div className="rounded-xl border border-wesal-palm/30 bg-emerald-50 p-5 space-y-3 text-sm">
            <p className="font-bold text-wesal-palm-dark">
              {locale === "ar" ? "تم إنشاء الحساب بنجاح!" : "Account Created Successfully!"}
            </p>
            <p className="text-xs text-wesal-charcoal-muted">
              {locale === "ar"
                ? "بما أن خادم البريد SMTP غير مضبوط في وضع التطوير، يمكنك تأكيد بريدك مباشرة عبر هذا الرابط أو الانتقال للوحة التحكم:"
                : "SMTP is unconfigured in dev mode. Verify your email directly or proceed to your dashboard:"}
            </p>
            <div className="flex flex-wrap gap-2">
              <a href={devVerifyUrl} className="wesal-btn-primary text-xs">
                {locale === "ar" ? "تأكيد البريد الإلكتروني" : "Verify Email Now"}
              </a>
              <Link href="/dashboard/citizen" className="wesal-btn-outline text-xs">
                {locale === "ar" ? "لوحة صاحب القصة" : "Citizen Dashboard"}
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800">
                {errorMsg}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="wesal-label">{t.auth.fullName} *</label>
                <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="wesal-input" />
              </div>
              <div>
                <label className="wesal-label">{t.auth.phone}</label>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="wesal-input" placeholder="01XXXXXXXXX" />
              </div>
            </div>
            <div>
              <label className="wesal-label">{t.auth.email} *</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="wesal-input" />
            </div>
            <div>
              <label className="wesal-label">{t.auth.password} (8+) *</label>
              <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="wesal-input" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="wesal-label">{locale === "ar" ? "المركز بمحافظة قنا" : "Qena District"}</label>
                <select value={areaId} onChange={(e) => setAreaId(e.target.value)} className="wesal-input">
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>{locale === "ar" ? a.nameAr : a.nameEn}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="wesal-label">{locale === "ar" ? "القرية / الحي" : "Village / Area"}</label>
                <input type="text" value={village} onChange={(e) => setVillage(e.target.value)} className="wesal-input" />
              </div>
            </div>
            <button type="submit" disabled={loading} className="wesal-btn-primary w-full py-3">
              <UserPlus className="h-4 w-4" />
              <span>{loading ? "..." : locale === "ar" ? "إنشاء حساب صاحب قصة" : "Create Citizen Account"}</span>
            </button>
          </form>
        )}

        <p className="text-center text-xs text-wesal-charcoal-muted">
          {t.auth.haveAccount}{" "}
          <Link href="/auth/login" className="font-bold text-wesal-petrol hover:underline">
            {t.nav.login}
          </Link>
        </p>
      </div>
    </div>
  );
}
