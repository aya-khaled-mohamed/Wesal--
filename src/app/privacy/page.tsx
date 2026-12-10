"use client";

import React from "react";
import { Shield } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function PrivacyPolicyPage() {
  const { locale } = useApp();
  return (
    <div className="wesal-container py-12 max-w-4xl">
      <div className="wesal-card p-8 sm:p-10 space-y-6">
        <div className="flex items-center gap-3">
          <Shield className="h-8 w-8 text-wesal-petrol" />
          <h1 className="font-display text-3xl font-extrabold text-wesal-petrol-deep">
            {locale === "ar" ? "سياسة الخصوصية وحماية المصادر" : "Privacy & Source Protection Policy"}
          </h1>
        </div>
        <p className="text-sm leading-relaxed text-wesal-charcoal-muted">
          {locale === "ar"
            ? "تضع منصة وِصال (WESAL) في محافظة قنا حماية خصوصية المواطنين وأصحاب القصص في مقدمة أولوياتها التقنية والتحريرية."
            : "WESAL places the privacy and safety of Qena citizens and story owners at the core of our technical and editorial architecture."}
        </p>
        <div className="space-y-4 text-sm leading-7 text-wesal-charcoal">
          <h2 className="font-display text-lg font-bold text-wesal-petrol">
            {locale === "ar" ? "1. عدم الكشف العلني عن البيانات الشخصية" : "1. Zero Public Exposure of Personal Data"}
          </h2>
          <p>
            {locale === "ar"
              ? "لا تعرض واجهات المنصة أو خرائط قنا العامة أبداً عناوين المنازل الخاصة، أو أرقام الهواتف، أو البريد الإلكتروني الشخصي للمواطنين. تُعرض القصص في قسم «قصص تبحث عن صحفي» بملخصات منقحة ومجهولة الهوية."
              : "Public APIs and Qena maps never reveal private home addresses, phone numbers, or personal emails. Waiting stories display anonymized, moderator-reviewed summaries only."}
          </p>
          <h2 className="font-display text-lg font-bold text-wesal-petrol">
            {locale === "ar" ? "2. سرية الهوية والمستندات الخاصة" : "2. Source Confidentiality & Private Storage"}
          </h2>
          <p>
            {locale === "ar"
              ? "تُخزن المرفقات الحساسة ومستندات توثيق الصحفيين خارج المجلد العام للخادم، ولا يمكن تحميلها إلا عبر نقاط وصول موثقة تخضع لفحص الصلاحيات وسجلات التدقيق."
              : "Sensitive citizen evidence and journalist verification documents are stored outside public web directories and streamed only via authenticated, role-checked endpoints."}
          </p>
          <h2 className="font-display text-lg font-bold text-wesal-petrol">
            {locale === "ar" ? "3. حق تصدير البيانات وحذف الحساب" : "3. Data Export & Account Deletion Rights"}
          </h2>
          <p>
            {locale === "ar"
              ? "يحق لكل مستخدم تحميل نسخة كاملة من بياناته بصيغة JSON أو طلب حذف حسابه مباشرة من إعدادات لوحة التحكم الخاصة به."
              : "Every registered user can export their personal account data as JSON or delete/anonymize their account directly from dashboard settings."}
          </p>
        </div>
      </div>
    </div>
  );
}
