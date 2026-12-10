"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ChevronDown, Mail, MapPin, Phone, Send } from "lucide-react";
import { useApp } from "@/components/AppProvider";

const FAQS = [
  {
    qAr: "هل تُنشر بياناتي الشخصية أو رقم هاتفي عند إرسال قصة؟",
    qEn: "Are my personal details or phone number ever shown publicly?",
    aAr: "لا أبداً. تُحفظ بياناتك في قاعدة بيانات مؤمنة، ولا يظهر للجمهور أو حتى للصحفيين في البداية سوى ملخص منقّح، كما يمكنك تفعيل خيار سرية الهوية بالكامل.",
    aEn: "Never. Your personal details stay strictly private; public waiting leads are anonymized and you can enable full source confidentiality.",
  },
  {
    qAr: "هل توثيق حساب الصحفي في وِصال يتطلب اشتراكاً مدفوعاً؟",
    qEn: "Does journalist verification require a paid subscription?",
    aAr: "لا، توثيق الصحفيين مجاني 100% وتقوم به لجنة الإدارة بعد مراجعة إثبات الصفة الصحفية (كارنيه النقابة أو خطاب جهة إعلامية معتمدة).",
    aEn: "No. Journalist verification is 100% free and manually reviewed by WESAL administrators using official credentials.",
  },
  {
    qAr: "ما نوع القصص التي يمكن نشرها في قسم أبرز القصص المنشورة؟",
    qEn: "Which stories appear in Published Stories?",
    aAr: "يقتصر النشر حصرياً على التحقيقات والقصص التي وصلت عبر مواطني قنا وخضعت للمراجعة والتحقق الميداني من صحفيي وِصال الموثقين.",
    aEn: "Exclusively stories submitted from Qena and investigated/published through verified WESAL journalists—never external news feeds.",
  },
  {
    qAr: "كيف أتابع حالة قصتي بعد إرسالها؟",
    qEn: "How do I track my submitted story?",
    aAr: "تحصل فور الإرسال على رمز تتبع فريد (WSL-QNA-...)، ويمكنك متابعة جميع المراحل وطلبات التواصل والرسائل من لوحة صاحب القصة.",
    aEn: "You receive a unique tracking ID (WSL-QNA-...) and can follow every milestone, contact request, and message in your Citizen Dashboard.",
  },
];

export default function ContactPage() {
  const { locale, notify } = useApp();
  const [tab, setTab] = useState<"CONTACT" | "REPORT">("CONTACT");
  const [openFaq, setOpenFaq] = useState<number>(0);

  // Contact Form
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState("GENERAL");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  // Technical / Content Report Form
  const [reportTargetType, setReportTargetType] = useState("TECHNICAL");
  const [reportCategory, setReportCategory] = useState("TECHNICAL_BUG");
  const [reportEmail, setReportEmail] = useState("");
  const [reportSubject, setReportSubject] = useState("");
  const [reportDescription, setReportDescription] = useState("");

  const submitContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, category, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(locale === "ar" ? data.errorAr || data.error : data.error, "error");
        return;
      }
      notify(locale === "ar" ? data.messageAr : data.messageEn, "success");
      setFullName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
    } finally {
      setSending(false);
    }
  };

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: reportTargetType,
          category: reportCategory,
          reporterEmail: reportEmail || undefined,
          subject: reportSubject,
          description: reportDescription,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(locale === "ar" ? data.errorAr || data.error : data.error, "error");
        return;
      }
      notify(locale === "ar" ? data.messageAr : data.messageEn, "success");
      setReportSubject("");
      setReportDescription("");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="wesal-container py-10 sm:py-14 max-w-6xl space-y-12">
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Support Info Column */}
        <div className="lg:col-span-4 space-y-5">
          <div className="wesal-card p-6 bg-nile-gradient text-white">
            <h1 className="font-display text-2xl font-extrabold">
              {locale === "ar" ? "تواصل معنا" : "Contact & Support"}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-wesal-ivory/85">
              {locale === "ar"
                ? "فريق دعم وتحرير وِصال في محافظة قنا جاهز للإجابة عن استفساراتكم وملاحظاتكم وبلاغات الدعم الفني."
                : "Our Qena editorial & technical support desk is here to assist citizens, journalists, and community partners."}
            </p>

            <div className="mt-6 space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-wesal-orange" />
                <span dir="ltr">+20 96 533 0190</span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-wesal-orange" />
                <span>desk@wesal-qena.eg</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-wesal-orange" />
                <span>{locale === "ar" ? "محافظة قنا — جمهورية مصر العربية" : "Qena Governorate, Egypt"}</span>
              </div>
            </div>
          </div>

          <div className="wesal-card p-5 space-y-2.5 text-xs">
            <h2 className="font-bold text-wesal-petrol">
              {locale === "ar" ? "السياسات واللوائح" : "Policies & Legal"}
            </h2>
            <div className="flex flex-col gap-2">
              <Link href="/privacy" className="text-wesal-charcoal hover:text-wesal-petrol underline">
                {locale === "ar" ? "سياسة الخصوصية وحماية المصادر" : "Privacy & Source Protection Policy"}
              </Link>
              <Link href="/terms" className="text-wesal-charcoal hover:text-wesal-petrol underline">
                {locale === "ar" ? "الشروط والأحكام وميثاق الاستخدام" : "Terms of Service"}
              </Link>
            </div>
          </div>
        </div>

        {/* Contact & Report Forms Column */}
        <div className="lg:col-span-8 wesal-card p-6 sm:p-8">
          <div className="flex gap-2 border-b border-wesal-border pb-4 mb-6">
            <button
              type="button"
              onClick={() => setTab("CONTACT")}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                tab === "CONTACT" ? "bg-wesal-petrol text-white" : "bg-wesal-ivory text-wesal-charcoal"
              }`}
            >
              {locale === "ar" ? "نموذج التواصل العام" : "General Support Form"}
            </button>
            <button
              type="button"
              onClick={() => setTab("REPORT")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
                tab === "REPORT" ? "bg-red-700 text-white" : "bg-wesal-ivory text-wesal-charcoal"
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>{locale === "ar" ? "الإبلاغ عن مشكلة فنية أو محتوى" : "Report Technical Issue / Abuse"}</span>
            </button>
          </div>

          {tab === "CONTACT" ? (
            <form onSubmit={submitContact} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="wesal-label">{locale === "ar" ? "الاسم بالكامل *" : "Full Name *"}</label>
                  <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="wesal-input" />
                </div>
                <div>
                  <label className="wesal-label">{locale === "ar" ? "البريد الإلكتروني *" : "Email *"}</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="wesal-input" />
                </div>
                <div>
                  <label className="wesal-label">{locale === "ar" ? "رقم الهاتف (اختياري)" : "Phone (Optional)"}</label>
                  <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="wesal-input" />
                </div>
                <div>
                  <label className="wesal-label">{locale === "ar" ? "فئة الدعم *" : "Support Category *"}</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="wesal-input">
                    <option value="GENERAL">{locale === "ar" ? "استفسار عام" : "General Inquiry"}</option>
                    <option value="CITIZEN_SUPPORT">{locale === "ar" ? "دعم أصحاب القصص" : "Citizen Support"}</option>
                    <option value="JOURNALIST_SUPPORT">{locale === "ar" ? "دعم الصحفيين والتوثيق" : "Journalist Verification Support"}</option>
                    <option value="MEDIA_PARTNERSHIP">{locale === "ar" ? "شراكات إعلامية" : "Media Partnerships"}</option>
                    <option value="TECHNICAL">{locale === "ar" ? "دعم فني" : "Technical Support"}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="wesal-label">{locale === "ar" ? "موضوع الرسالة *" : "Subject *"}</label>
                <input type="text" required value={subject} onChange={(e) => setSubject(e.target.value)} className="wesal-input" />
              </div>
              <div>
                <label className="wesal-label">{locale === "ar" ? "نص الرسالة *" : "Message *"}</label>
                <textarea rows={5} required minLength={10} value={message} onChange={(e) => setMessage(e.target.value)} className="wesal-input" />
              </div>
              <button type="submit" disabled={sending} className="wesal-btn-primary">
                <Send className="h-4 w-4" />
                <span>{sending ? "..." : locale === "ar" ? "إرسال الرسالة" : "Send Message"}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={submitReport} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="wesal-label">{locale === "ar" ? "نوع البلاغ" : "Report Scope"}</label>
                  <select value={reportTargetType} onChange={(e) => setReportTargetType(e.target.value)} className="wesal-input">
                    <option value="TECHNICAL">{locale === "ar" ? "مشكلة فنية بالموقع" : "Technical Problem"}</option>
                    <option value="ARTICLE">{locale === "ar" ? "محتوى منشور غير دقيق" : "Published Content Issue"}</option>
                    <option value="STORY">{locale === "ar" ? "قصة مخالفة" : "Inappropriate Story"}</option>
                    <option value="USER">{locale === "ar" ? "سلوك غير مهني / انتحال" : "User Conduct / Impersonation"}</option>
                  </select>
                </div>
                <div>
                  <label className="wesal-label">{locale === "ar" ? "تصنيف البلاغ" : "Category"}</label>
                  <select value={reportCategory} onChange={(e) => setReportCategory(e.target.value)} className="wesal-input">
                    <option value="TECHNICAL_BUG">{locale === "ar" ? "عطل فني" : "Technical Bug"}</option>
                    <option value="PRIVACY_VIOLATION">{locale === "ar" ? "انتهاك خصوصية" : "Privacy Violation"}</option>
                    <option value="MISINFORMATION">{locale === "ar" ? "معلومات مضللة" : "Misinformation"}</option>
                    <option value="HARASSMENT">{locale === "ar" ? "إساءة أو تحرش" : "Harassment"}</option>
                    <option value="OTHER">{locale === "ar" ? "أخرى" : "Other"}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="wesal-label">{locale === "ar" ? "بريدك الإلكتروني للتواصل (اختياري)" : "Your Email (Optional)"}</label>
                <input type="email" value={reportEmail} onChange={(e) => setReportEmail(e.target.value)} className="wesal-input" />
              </div>
              <div>
                <label className="wesal-label">{locale === "ar" ? "عنوان البلاغ *" : "Report Subject *"}</label>
                <input type="text" required value={reportSubject} onChange={(e) => setReportSubject(e.target.value)} className="wesal-input" />
              </div>
              <div>
                <label className="wesal-label">{locale === "ar" ? "التفاصيل الكاملة *" : "Full Details *"}</label>
                <textarea rows={4} required minLength={10} value={reportDescription} onChange={(e) => setReportDescription(e.target.value)} className="wesal-input" />
              </div>
              <button type="submit" disabled={sending} className="wesal-btn-primary bg-red-700 hover:bg-red-800">
                {sending ? "..." : locale === "ar" ? "إرسال البلاغ للإدارة" : "Submit Report"}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* FAQ Accordion */}
      <div className="max-w-4xl mx-auto">
        <h2 className="font-display text-2xl font-extrabold text-wesal-petrol-deep text-center mb-6">
          {locale === "ar" ? "الأسئلة الشائعة" : "Frequently Asked Questions"}
        </h2>
        <div className="space-y-3">
          {FAQS.map((faq, idx) => (
            <div key={idx} className="wesal-card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                className="flex w-full items-center justify-between gap-4 p-5 text-start font-display text-sm font-bold text-wesal-charcoal"
              >
                <span>{locale === "ar" ? faq.qAr : faq.qEn}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-wesal-petrol transition-transform ${
                    openFaq === idx ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openFaq === idx && (
                <div className="border-t border-wesal-border/70 bg-wesal-ivory px-5 py-4 text-sm leading-relaxed text-wesal-charcoal-muted">
                  {locale === "ar" ? faq.aAr : faq.aEn}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
