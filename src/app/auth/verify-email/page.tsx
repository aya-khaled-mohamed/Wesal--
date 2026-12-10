"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { useApp } from "@/components/AppProvider";

function VerifyEmailContent() {
  const { locale, refreshAuth } = useApp();
  const params = useSearchParams();
  const token = params.get("token");
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMsg(locale === "ar" ? "رمز التأكيد مفقود." : "Verification token missing.");
      return;
    }
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(async ({ ok, d }) => {
        if (ok) {
          setStatus("ok");
          setMsg(d.messageAr || "Email verified.");
          await refreshAuth();
        } else {
          setStatus("error");
          setMsg(locale === "ar" ? d.errorAr || d.error : d.error);
        }
      })
      .catch(() => setStatus("error"));
  }, [token, locale, refreshAuth]);

  return (
    <div className="wesal-container py-16 max-w-md text-center">
      <div className="wesal-card p-8 space-y-4">
        {status === "loading" ? (
          <p className="text-sm">{locale === "ar" ? "جارٍ التحقق من البريد الإلكتروني..." : "Verifying email..."}</p>
        ) : status === "ok" ? (
          <>
            <CheckCircle2 className="mx-auto h-12 w-12 text-wesal-palm" />
            <h1 className="font-display text-xl font-extrabold text-wesal-petrol-deep">
              {locale === "ar" ? "تم تأكيد بريدك الإلكتروني بنجاح" : "Email Verified Successfully"}
            </h1>
            <p className="text-xs text-wesal-charcoal-muted">{msg}</p>
            <Link href="/dashboard/citizen" className="wesal-btn-primary w-full">
              {locale === "ar" ? "الانتقال إلى لوحة التحكم" : "Continue to Dashboard"}
            </Link>
          </>
        ) : (
          <>
            <XCircle className="mx-auto h-12 w-12 text-red-600" />
            <h1 className="font-display text-xl font-extrabold text-red-800">
              {locale === "ar" ? "تعذر تأكيد الرابط" : "Verification Failed"}
            </h1>
            <p className="text-xs text-wesal-charcoal-muted">{msg}</p>
            <Link href="/auth/login" className="wesal-btn-outline w-full">
              {locale === "ar" ? "تسجيل الدخول" : "Sign In"}
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="wesal-container py-16 text-center">...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
