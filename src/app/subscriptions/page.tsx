"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  FileText,
  Scale,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { formatDateLocalized } from "@/lib/i18n";

interface PlanItem {
  id: string;
  code: string;
  audience: "CITIZEN" | "JOURNALIST";
  tier: "FREE" | "ADVANCED";
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  priceEgp: number;
  featuresAr: string[];
  featuresEn: string[];
}

interface PaymentRecord {
  id: string;
  invoiceNumber: string;
  amountEgp: number;
  currency: string;
  provider: string;
  status: string;
  createdAt: string;
}

export default function SubscriptionsPage() {
  const { locale, user, refreshAuth, notify } = useApp();
  const [audience, setAudience] = useState<"CITIZEN" | "JOURNALIST">("CITIZEN");
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [currentPlanCode, setCurrentPlanCode] = useState<string | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [paymobConfigured, setPaymobConfigured] = useState(false);
  const [processingCode, setProcessingCode] = useState<string | null>(null);
  const [checkoutNotice, setCheckoutNotice] = useState<{
    message: string;
    invoice?: string;
    requiredEnvVars?: string[];
  } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/subscriptions");
    if (res.ok) {
      const data = await res.json();
      setPlans(data.plans ?? []);
      setCurrentPlanCode(data.currentSubscription?.plan?.code ?? null);
      setPayments(data.payments ?? []);
      setPaymobConfigured(Boolean(data.paymobConfigured));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (user?.role === "JOURNALIST") setAudience("JOURNALIST");
    else if (user?.role === "CITIZEN") setAudience("CITIZEN");
  }, [user]);

  const handleSelectPlan = async (plan: PlanItem) => {
    if (!user) {
      notify(locale === "ar" ? "يرجى تسجيل الدخول أولاً لاختيار الباقة." : "Please sign in first.", "info");
      return;
    }

    setProcessingCode(plan.code);
    setCheckoutNotice(null);
    try {
      const res = await fetch("/api/subscriptions/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode: plan.code, provider: "PAYMOB" }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(locale === "ar" ? data.errorAr || data.error : data.error, "error");
        return;
      }

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      setCheckoutNotice({
        message: locale === "ar" ? data.messageAr : data.messageEn,
        invoice: data.payment?.invoiceNumber,
        requiredEnvVars: data.requiredEnvVars,
      });
      notify(locale === "ar" ? data.messageAr : data.messageEn, data.activated ? "success" : "info");
      await refreshAuth();
      await load();
    } finally {
      setProcessingCode(null);
    }
  };

  const handleCancel = async () => {
    const res = await fetch("/api/subscriptions/cancel", { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      notify(locale === "ar" ? data.messageAr : data.messageEn, "success");
      await refreshAuth();
      await load();
    } else {
      notify(locale === "ar" ? data.errorAr || data.error : data.error, "error");
    }
  };

  const visiblePlans = plans.filter((p) => p.audience === audience);

  return (
    <div className="wesal-container py-10 sm:py-14 max-w-6xl">
      <div className="text-center max-w-3xl mx-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-wesal-gold/20 border border-wesal-gold/50 px-3.5 py-1 text-xs font-bold text-wesal-petrol-deep">
          <CreditCard className="h-3.5 w-3.5 text-wesal-petrol" />
          {locale === "ar" ? "العضويات والاشتراكات — مرونة شفافة" : "Transparent Memberships & Plans"}
        </span>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-wesal-petrol-deep sm:text-4xl">
          {locale === "ar" ? "اختر الخطة الأنسب لك في وِصال" : "Choose Your WESAL Plan"}
        </h1>
        <p className="mt-2 text-sm text-wesal-charcoal-muted">
          {locale === "ar"
            ? "باقات منفصلة لأصحاب القصص وللصحفيين الموثقين، بأسعار وحدود قابلة للإدارة والتعديل من لوحة الإدارة، مع التزام كامل باستقلال التحرير."
            : "Dedicated plans for Citizens and Verified Journalists—fully configurable by administrators with strict editorial independence."}
        </p>

        {/* Audience Toggle */}
        <div className="mt-7 inline-flex rounded-2xl border border-wesal-border bg-white p-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => setAudience("CITIZEN")}
            className={`rounded-xl px-6 py-2.5 text-sm font-bold transition-all ${
              audience === "CITIZEN"
                ? "bg-wesal-palm text-white shadow"
                : "text-wesal-charcoal hover:bg-wesal-ivory"
            }`}
          >
            {locale === "ar" ? "لأصحاب القصص (المواطنين)" : "For Story Owners (Citizens)"}
          </button>
          <button
            type="button"
            onClick={() => setAudience("JOURNALIST")}
            className={`rounded-xl px-6 py-2.5 text-sm font-bold transition-all ${
              audience === "JOURNALIST"
                ? "bg-wesal-petrol text-white shadow"
                : "text-wesal-charcoal hover:bg-wesal-ivory"
            }`}
          >
            {locale === "ar" ? "للصحفيين الموثقين" : "For Verified Journalists"}
          </button>
        </div>
      </div>

      {/* Editorial Independence Charter Notice */}
      <div className="mt-8 rounded-2xl border border-wesal-petrol/25 bg-teal-50/70 p-5 flex items-start gap-3 text-xs leading-relaxed text-wesal-petrol-deep">
        <Scale className="h-5 w-5 shrink-0 text-wesal-petrol mt-0.5" />
        <div>
          <p className="font-extrabold text-sm">
            {locale === "ar" ? "ميثاق النزاهة التحريرية في وِصال:" : "WESAL Editorial Independence Guarantee:"}
          </p>
          <ul className="mt-1.5 list-disc ps-5 space-y-1">
            <li>
              {locale === "ar"
                ? "توثيق الصحفيين مجاني بالكامل ويخضع فقط للمراجعة الإدارية للمستندات، وليس ميزة مدفوعة أبداً."
                : "Journalist verification is ALWAYS free and admin-reviewed—never a paid feature."}
            </li>
            <li>
              {locale === "ar"
                ? "لا يُمنح أي وعد بالنشر مقابل الاشتراك، ولا تُعطى أولوية تحريرية لقضايا الصالح العام بناءً على الباقة المالية."
                : "Publication is never guaranteed for payment, and public-interest stories are never deprioritized based on subscription tier."}
            </li>
          </ul>
        </div>
      </div>

      {/* Checkout Notice (e.g. Paymob configuration status — honest, never simulated!) */}
      {checkoutNotice && (
        <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950 space-y-2">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
            <div>
              <p className="font-bold">{checkoutNotice.message}</p>
              {checkoutNotice.invoice && (
                <p className="mt-1 text-xs font-mono">
                  {locale === "ar" ? "رقم الفاتورة:" : "Invoice #:"} {checkoutNotice.invoice}
                </p>
              )}
              {checkoutNotice.requiredEnvVars && checkoutNotice.requiredEnvVars.length > 0 && (
                <p className="mt-2 text-xs text-amber-900">
                  {locale === "ar" ? "متغيرات البيئة المطلوبة لـ Paymob: " : "Required Paymob Env Vars: "}
                  <code className="rounded bg-white/80 px-1.5 py-0.5">
                    {checkoutNotice.requiredEnvVars.join(", ")}
                  </code>
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Plan Cards */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {visiblePlans.map((plan) => {
          const isAdvanced = plan.tier === "ADVANCED";
          const isCurrent = currentPlanCode === plan.code;
          const features = locale === "ar" ? plan.featuresAr : plan.featuresEn;

          return (
            <div
              key={plan.id}
              className={`wesal-card relative flex flex-col justify-between overflow-hidden ${
                isAdvanced ? "border-2 border-wesal-petrol shadow-editorial" : ""
              }`}
            >
              <div
                className={`p-6 ${
                  isAdvanced
                    ? audience === "JOURNALIST"
                      ? "bg-wesal-petrol text-white"
                      : "bg-wesal-palm text-white"
                    : "bg-wesal-ivory-warm text-wesal-petrol-deep"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wide opacity-90">
                    {isAdvanced
                      ? locale === "ar"
                        ? "الباقة المتقدمة"
                        : "Advanced Plan"
                      : locale === "ar"
                        ? "الباقة المجانية"
                        : "Free Plan"}
                  </span>
                  {isCurrent && (
                    <span className="rounded-full bg-wesal-orange px-2.5 py-0.5 text-[11px] font-extrabold text-wesal-charcoal">
                      {locale === "ar" ? "باقتك الحالية" : "Current Plan"}
                    </span>
                  )}
                </div>

                <h2 className="mt-2 font-display text-xl font-extrabold">
                  {locale === "ar" ? plan.nameAr : plan.nameEn}
                </h2>
                <p className="mt-1.5 text-xs opacity-90 leading-relaxed">
                  {locale === "ar" ? plan.descriptionAr : plan.descriptionEn}
                </p>

                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-extrabold">
                    {plan.priceEgp === 0
                      ? locale === "ar"
                        ? "مجاناً"
                        : "Free"
                      : plan.priceEgp}
                  </span>
                  {plan.priceEgp > 0 && (
                    <span className="text-sm font-semibold opacity-90">
                      {locale === "ar" ? "جنيه / شهر" : "EGP / month"}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <ul className="space-y-3 text-sm">
                  {features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-wesal-palm mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-7 space-y-2">
                  {!user ? (
                    <Link href="/auth/login" className="wesal-btn-primary w-full py-3">
                      {locale === "ar" ? "سجّل الدخول للاشتراك" : "Sign In to Subscribe"}
                    </Link>
                  ) : isCurrent ? (
                    isAdvanced ? (
                      <button
                        type="button"
                        onClick={handleCancel}
                        className="wesal-btn-outline w-full py-2.5 border-red-200 text-red-700 hover:bg-red-50"
                      >
                        {locale === "ar" ? "إلغاء الاشتراك المتقدم" : "Cancel Advanced Plan"}
                      </button>
                    ) : (
                      <div className="rounded-xl bg-wesal-ivory p-3 text-center text-xs font-bold text-wesal-palm-dark">
                        {locale === "ar" ? "مفعّلة حالياً على حسابك" : "Currently Active on Your Account"}
                      </div>
                    )
                  ) : (
                    <button
                      type="button"
                      disabled={processingCode === plan.code}
                      onClick={() => handleSelectPlan(plan)}
                      className={`w-full py-3 ${isAdvanced ? "wesal-btn-primary" : "wesal-btn-outline"}`}
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>
                        {processingCode === plan.code
                          ? "..."
                          : plan.priceEgp === 0
                            ? locale === "ar"
                              ? "التحويل للباقة المجانية"
                              : "Switch to Free Plan"
                            : locale === "ar"
                              ? "اشترك الآن عبر Paymob"
                              : "Subscribe via Paymob"}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Payment Gateway Status & User Invoices */}
      <div className="mt-10 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 wesal-card p-6 space-y-3">
          <h3 className="font-display text-base font-extrabold text-wesal-petrol flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-wesal-palm" />
            {locale === "ar" ? "بوابة الدفع المصرية (Paymob)" : "Egyptian Payment Gateway (Paymob)"}
          </h3>
          <p className="text-xs leading-relaxed text-wesal-charcoal-muted">
            {locale === "ar"
              ? "يدعم النظام بنية ربط معيارية مع Paymob Intention API (بطاقات بنكية، ميزة، ومحافظ إلكترونية) مع التحقق التشفيري من توقيع Webhook عبر HMAC-SHA512."
              : "Modular integration supporting Paymob Unified Checkout (Cards, Meeza, Mobile Wallets) with cryptographic HMAC-SHA512 webhook verification."}
          </p>
          <div className="inline-flex items-center gap-2 rounded-full border border-wesal-border bg-wesal-ivory px-3 py-1 text-xs font-bold">
            <span
              className={`h-2 w-2 rounded-full ${
                paymobConfigured ? "bg-wesal-palm" : "bg-wesal-orange"
              }`}
            />
            <span>
              {paymobConfigured
                ? locale === "ar"
                  ? "بوابة Paymob مفعّلة وجاهزة"
                  : "Paymob Gateway Configured"
                : locale === "ar"
                  ? "بانتظار ضبط مفاتيح Paymob في .env (لا محاكاة وهمية)"
                  : "Awaiting Paymob API Keys in .env (No Simulated Payments)"}
            </span>
          </div>
        </div>

        <div className="lg:col-span-7 wesal-card p-6">
          <h3 className="font-display text-base font-extrabold text-wesal-petrol flex items-center gap-2 mb-4">
            <FileText className="h-5 w-5 text-wesal-gold-dark" />
            {locale === "ar" ? "سجل الفواتير والمدفوعات" : "Your Invoices & Billing History"}
          </h3>
          {payments.length === 0 ? (
            <p className="text-xs text-wesal-charcoal-muted">
              {locale === "ar" ? "لا توجد فواتير مسجلة على حسابك حتى الآن." : "No invoices recorded yet."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-wesal-border text-wesal-charcoal-muted">
                    <th className="py-2 text-start">{locale === "ar" ? "رقم الفاتورة" : "Invoice #"}</th>
                    <th className="py-2 text-start">{locale === "ar" ? "المبلغ" : "Amount"}</th>
                    <th className="py-2 text-start">{locale === "ar" ? "الحالة" : "Status"}</th>
                    <th className="py-2 text-start">{locale === "ar" ? "التاريخ" : "Date"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-wesal-border/60">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 font-mono font-bold">{p.invoiceNumber}</td>
                      <td className="py-2.5 font-bold">{p.amountEgp} {p.currency}</td>
                      <td className="py-2.5">
                        <span className="rounded-full bg-wesal-ivory-warm px-2 py-0.5 font-bold">
                          {p.status}
                        </span>
                      </td>
                      <td className="py-2.5 text-wesal-charcoal-muted">{formatDateLocalized(p.createdAt, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
