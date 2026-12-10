"use client";

import React from "react";
import { FileText } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function TermsPage() {
  const { locale } = useApp();
  return (
    <div className="wesal-container py-12 max-w-4xl">
      <div className="wesal-card p-8 sm:p-10 space-y-6">
        <div className="flex items-center gap-3">
          <FileText className="h-8 w-8 text-wesal-petrol" />
          <h1 className="font-display text-3xl font-extrabold text-wesal-petrol-deep">
            {locale === "ar" ? "الشروط والأحكام وميثاق الاستخدام" : "Terms of Service"}
          </h1>
        </div>
        <div className="space-y-4 text-sm leading-7 text-wesal-charcoal">
          <h2 className="font-display text-lg font-bold text-wesal-petrol">
            {locale === "ar" ? "1. نطاق المنصة وميثاق المصداقية" : "1. Platform Scope & Integrity"}
          </h2>
          <p>
            {locale === "ar"
              ? "منصة وِصال مخصصة حصراً لخدمة الصحافة المحلية في محافظة قنا. يلتزم أصحاب القصص بتقديم معلومات صادقة وموثقة قدر الإمكان، دون تشهير أو انتهاك لخصوصية الآخرين."
              : "WESAL serves local journalism in Qena Governorate. Citizens agree to submit truthful information without defamation or unlawful privacy intrusion."}
          </p>
          <h2 className="font-display text-lg font-bold text-wesal-petrol">
            {locale === "ar" ? "2. التزامات الصحفيين الموثقين" : "2. Verified Journalist Responsibilities"}
          </h2>
          <p>
            {locale === "ar"
              ? "يلتزم الصحفيون المعتمدون بميثاق الشرف الصحفي المصري، وحماية سرية المصادر التي تطلب ذلك، والتحقق الميداني قبل نشر أي تحقيق عبر وِصال."
              : "Verified journalists uphold Egyptian press ethics, honor source confidentiality requests, and perform independent fact-checking before publishing on WESAL."}
          </p>
          <h2 className="font-display text-lg font-bold text-wesal-petrol">
            {locale === "ar" ? "3. الاشتراكات واستقلالية القرار التحريري" : "3. Subscriptions & Editorial Independence"}
          </h2>
          <p>
            {locale === "ar"
              ? "توفر الباقات المتقدمة أدوات تنظيم ومساحات رفع وفلاتر إضافية فقط، ولا تمنح توثيقاً صحفياً ولا تضمن النشر ولا تؤثر على تقييم فريق التحرير."
              : "Advanced plans provide productivity, storage, and filtering tools only. Payments never buy journalist verification or guarantee editorial publication."}
          </p>
        </div>
      </div>
    </div>
  );
}
