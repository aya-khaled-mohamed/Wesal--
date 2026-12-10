"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, LogIn } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { WesalLogo } from "@/components/WesalLogo";

export default function LoginPage() {
  const { locale, t, refreshAuth, notify } = useApp();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(locale === "ar" ? data.errorAr || data.error : data.error);
        return;
      }
      await refreshAuth();
      notify(locale === "ar" ? `مرحباً بعودتك، ${data.user.fullName}` : `Welcome back, ${data.user.fullName}`, "success");

      if (data.user.role === "ADMIN" || data.user.role === "MODERATOR") {
        router.push("/dashboard/admin");
      } else if (data.user.role === "JOURNALIST") {
        router.push("/dashboard/journalist");
      } else {
        router.push("/dashboard/citizen");
      }
    } catch {
      setErrorMsg(locale === "ar" ? "تعذر تسجيل الدخول." : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="wesal-container py-12 sm:py-16 max-w-md">
      <div className="wesal-card p-7 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center">
          <WesalLogo locale={locale} size="md" />
          <h1 className="mt-4 font-display text-2xl font-extrabold text-wesal-petrol-deep">
            {t.auth.loginTitle}
          </h1>
          <p className="mt-1 text-xs text-wesal-charcoal-muted">{t.auth.loginSubtitle}</p>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="wesal-label">{t.auth.email}</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="wesal-input"
              placeholder="name@wesal-qena.eg"
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="wesal-label">{t.auth.password}</label>
              <Link href="/auth/forgot-password" className="text-xs font-semibold text-wesal-petrol hover:underline">
                {t.auth.forgotPassword}
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="wesal-input"
              placeholder="••••••••"
            />
          </div>
          <button type="submit" disabled={loading} className="wesal-btn-primary w-full py-3">
            <LogIn className="h-4 w-4" />
            <span>{loading ? "..." : t.nav.login}</span>
          </button>
        </form>

        <div className="text-center text-xs text-wesal-charcoal-muted">
          {t.auth.noAccount}{" "}
          <Link href="/auth/register" className="font-bold text-wesal-petrol hover:underline">
            {t.nav.register}
          </Link>{" "}
          |{" "}
          <Link href="/journalists/register" className="font-bold text-wesal-palm hover:underline">
            {t.nav.joinJournalists}
          </Link>
        </div>

        {/* Seeded Test Accounts Helper for Instant Testing */}
        <div className="rounded-xl border border-wesal-gold/50 bg-wesal-ivory p-4 text-[11px] space-y-2">
          <p className="font-bold text-wesal-petrol flex items-center gap-1.5">
            <KeyRound className="h-3.5 w-3.5 text-wesal-orange-dark" />
            {locale === "ar" ? "حسابات تجريبية جاهزة للاختبار (اضغط للتعبئة):" : "Seeded Demo Accounts (Click to fill):"}
          </p>
          <div className="grid gap-1.5">
            {[
              { labelAr: "مدير النظام (Admin)", labelEn: "Admin", e: "admin@wesal-qena.eg", p: "Admin@Wesal2026" },
              { labelAr: "صحفي موثق (أحمد الدندراوي)", labelEn: "Verified Journalist", e: "ahmed.journalist@wesal-qena.eg", p: "Journalist@2026" },
              { labelAr: "صاحب قصة / مواطن (محمود)", labelEn: "Citizen", e: "citizen@wesal-qena.eg", p: "Citizen@2026" },
            ].map((acc) => (
              <button
                key={acc.e}
                type="button"
                onClick={() => {
                  setEmail(acc.e);
                  setPassword(acc.p);
                }}
                className="flex items-center justify-between rounded-lg border border-wesal-border bg-white px-2.5 py-1.5 text-start hover:border-wesal-petrol"
              >
                <span className="font-bold text-wesal-charcoal">{locale === "ar" ? acc.labelAr : acc.labelEn}</span>
                <span className="font-mono text-[10px] text-wesal-charcoal-muted">{acc.e}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
