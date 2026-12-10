"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import { useApp } from "@/components/AppProvider";

function ResetPasswordContent() {
  const { locale } = useApp();
  const params = useSearchParams();
  const token = params.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (newPassword !== confirm) {
      setError(locale === "ar" ? "كلمتا المرور غير متطابقتين." : "Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(locale === "ar" ? data.errorAr || data.error : data.error);
        return;
      }
      setDone(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="wesal-container py-16 max-w-md">
      <div className="wesal-card p-8 space-y-5">
        <h1 className="font-display text-2xl font-extrabold text-wesal-petrol-deep">
          {locale === "ar" ? "تعيين كلمة مرور جديدة" : "Set New Password"}
        </h1>
        {done ? (
          <div className="space-y-4">
            <p className="rounded-xl bg-emerald-50 p-4 text-xs font-bold text-wesal-palm-dark">
              {locale === "ar" ? "تم تحديث كلمة المرور بنجاح!" : "Password updated successfully!"}
            </p>
            <Link href="/auth/login" className="wesal-btn-primary w-full">
              {locale === "ar" ? "تسجيل الدخول الآن" : "Sign In Now"}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</div>}
            <div>
              <label className="wesal-label">{locale === "ar" ? "كلمة المرور الجديدة (8 أحرف+)" : "New Password (8+ chars)"}</label>
              <input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="wesal-input" />
            </div>
            <div>
              <label className="wesal-label">{locale === "ar" ? "تأكيد كلمة المرور" : "Confirm Password"}</label>
              <input type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} className="wesal-input" />
            </div>
            <button type="submit" disabled={loading || !token} className="wesal-btn-primary w-full">
              <Lock className="h-4 w-4" />
              <span>{loading ? "..." : locale === "ar" ? "حفظ كلمة المرور الجديدة" : "Save Password"}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="wesal-container py-16 text-center">...</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
