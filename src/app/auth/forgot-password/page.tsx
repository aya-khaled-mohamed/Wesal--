"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function ForgotPasswordPage() {
  const { locale } = useApp();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ msg: string; devResetUrl?: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setResult({
        msg: locale === "ar" ? data.messageAr || data.error : data.messageEn || data.error,
        devResetUrl: data.devResetUrl,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="wesal-container py-16 max-w-md">
      <div className="wesal-card p-8 space-y-5">
        <h1 className="font-display text-2xl font-extrabold text-wesal-petrol-deep">
          {locale === "ar" ? "استعادة كلمة المرور" : "Reset Your Password"}
        </h1>
        <p className="text-xs text-wesal-charcoal-muted">
          {locale === "ar"
            ? "أدخل بريدك الإلكتروني المسجل لإصدار رابط آمن لإعادة تعيين كلمة المرور."
            : "Enter your registered email to generate a secure password reset link."}
        </p>

        {result ? (
          <div className="rounded-xl border border-wesal-palm/30 bg-emerald-50 p-4 text-xs space-y-3">
            <p className="font-bold text-wesal-palm-dark">{result.msg}</p>
            {result.devResetUrl && (
              <a href={result.devResetUrl} className="wesal-btn-primary text-xs w-full">
                {locale === "ar" ? "فتح رابط إعادة التعيين (بيئة التطوير)" : "Open Reset Link (Dev Preview)"}
              </a>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="wesal-label">{locale === "ar" ? "البريد الإلكتروني" : "Email Address"}</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="wesal-input" />
            </div>
            <button type="submit" disabled={loading} className="wesal-btn-primary w-full">
              <Mail className="h-4 w-4" />
              <span>{loading ? "..." : locale === "ar" ? "إرسال رابط الاستعادة" : "Send Reset Link"}</span>
            </button>
          </form>
        )}

        <Link href="/auth/login" className="block text-center text-xs font-bold text-wesal-petrol hover:underline">
          {locale === "ar" ? "العودة لتسجيل الدخول" : "Back to Sign In"}
        </Link>
      </div>
    </div>
  );
}
