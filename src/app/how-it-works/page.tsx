"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BellRing,
  CheckCircle2,
  FileCheck2,
  Handshake,
  MessageSquareLock,
  Newspaper,
  SearchCheck,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { NileWaveDivider } from "@/components/NileWaveDivider";

type ActorFilter = "ALL" | "CITIZEN" | "MODERATION" | "JOURNALIST";

const JOURNEY_STEPS = [
  {
    step: 1,
    actor: "CITIZEN" as const,
    icon: UserPlus,
    titleAr: "إنشاء حساب آمن للمواطن",
    titleEn: "Citizen Creates a Secure Account",
    summaryAr: "يُسجّل صاحب القصة حساباً موثوقاً في منصة وِصال خلال دقيقة واحدة، أو يُنشئ حسابه تلقائياً أثناء إرسال قصته الأولى.",
    summaryEn: "Story owners register securely in a minute or create their account seamlessly during Step 1 of submission.",
    detailAr: "تُحفظ كافة البيانات الشخصية بشكل مشفر، ولا تُعرض أبداً في الصفحات العامة أو محركات البحث.",
    detailEn: "Personal contact details are encrypted and never exposed on public pages or search engines.",
  },
  {
    step: 2,
    actor: "CITIZEN" as const,
    icon: Send,
    titleAr: "إرسال القصة والمستندات الداعمة",
    titleEn: "Citizen Submits Story & Supporting Evidence",
    summaryAr: "يملأ المواطن نموذجاً منظماً من 4 خطوات يحدد فيه التصنيف، المركز والقرية بمحافظة قنا، ويرفق الصور أو الفيديو أو المستندات.",
    summaryEn: "Using the 4-step wizard, the citizen selects category, Qena district & village, uploads files, and sets privacy preferences.",
    detailAr: "يمكن حفظ القصة كمسودة والعودة لتعديلها قبل الإرسال النهائي، مع إمكانية تفعيل خيار سرية الهوية والحصول على رمز تتبع فريد.",
    detailEn: "Stories can be saved as drafts, previewed before submission, marked confidential, and assigned a unique tracking ID.",
  },
  {
    step: 3,
    actor: "MODERATION" as const,
    icon: ShieldCheck,
    titleAr: "مراجعة فريق التحرير والإشراف في وِصال",
    titleEn: "WESAL Moderation Team Reviews the Submission",
    summaryAr: "يفحص فريق المراجعة القصة للتأكد من جديتها وصلتها بالصالح العام بمحافظة قنا، وتنقيح الملخص العام لحماية خصوصية صاحبها.",
    summaryEn: "Editorial moderators verify credibility, Qena relevance, assign priority, and prepare a privacy-safe anonymized summary.",
    detailAr: "يمكن للفريق طلب معلومات إضافية من المواطن عبر لوحة التحكم قبل اعتماد القصة، دون أي تحيز تجاري أو مدفوع.",
    detailEn: "Moderators can request clarifications directly through the Citizen Dashboard while preserving strict editorial impartiality.",
  },
  {
    step: 4,
    actor: "MODERATION" as const,
    icon: Sparkles,
    titleAr: "المطابقة الذكية مع الصحفيين الموثقين",
    titleEn: "Intelligent Story Matching with Verified Journalists",
    summaryAr: "تقوم خوارزمية وِصال الذكية بترشيح القصة للصحفيين الموثقين الأنسب استناداً إلى التخصص، والمركز الجغرافي، والكلمات المفتاحية، وتوفر الصحفي.",
    summaryEn: "WESAL's transparent matching engine scores and recommends the story to verified journalists by beat, Qena district, keywords, and capacity.",
    detailAr: "يشرح النظام لكل صحفي سبب الترشيح بشفافية كاملة دون كشف بيانات المواطن الخاصة.",
    detailEn: "Every recommendation displays transparent scoring reasons while keeping citizen identity strictly confidential.",
  },
  {
    step: 5,
    actor: "JOURNALIST" as const,
    icon: Handshake,
    titleAr: "إرسال الصحفي الموثق طلب تواصل",
    titleEn: "Verified Journalist Sends a Contact Request",
    summaryAr: "يستعرض الصحفي الموثق الملخص المعتمد، وإذا قرر تبني القصة يرسل طلب تواصل رسمياً لصاحبها موضحاً زاوية التحقيق.",
    summaryEn: "A verified journalist reviews the anonymized brief and sends a formal contact request to collaborate on the story.",
    detailAr: "فقط الصحفيون الذين اجتازوا التحقق الإداري لمستندات النقابة أو المؤسسة الإعلامية يمكنهم إرسال طلبات التواصل.",
    detailEn: "Only admin-verified journalists (never unverified or paid-only accounts) can request citizen contact.",
  },
  {
    step: 6,
    actor: "CITIZEN" as const,
    icon: MessageSquareLock,
    titleAr: "قبول التواصل وفتح محادثة داخلية آمنة",
    titleEn: "Citizen & Journalist Communicate Securely",
    summaryAr: "يملك المواطن القرار الكامل بقبول أو رفض طلب التواصل؛ وعند القبول تُفتح قناة رسائل آمنة داخل وِصال لمشاركة الملفات وتنسيق المواعيد.",
    summaryEn: "The citizen decides whether to accept. Acceptance opens an encrypted internal chat with file sharing and appointment scheduling.",
    detailAr: "يدعم مركز التواصل حظر المحادثة أو الإبلاغ الفوري في أي لحظة لضمان بيئة مهنية آمنة للطرفين.",
    detailEn: "Built-in block and abuse reporting controls keep both citizens and journalists safe throughout the process.",
  },
  {
    step: 7,
    actor: "JOURNALIST" as const,
    icon: SearchCheck,
    titleAr: "التحقيق الميداني والتحقق من المعلومات",
    titleEn: "Journalist Investigates & Fact-Checks",
    summaryAr: "يتحول مسار القصة إلى «قيد التحقيق الصحفي»، حيث يجري الصحفي المعاينة الميدانية ويستمع لجميع الأطراف ويتحقق من الوثائق.",
    summaryEn: "The story moves into Active Investigation as the reporter conducts field visits, interviews stakeholders, and verifies evidence.",
    detailAr: "تضمن هذه المرحلة أن كل خبر يُنشر في وِصال يستند إلى عمل صحفي حقيقي وموثوق وليس مجرد شائعات.",
    detailEn: "This guarantees every WESAL publication meets rigorous local investigative journalism standards.",
  },
  {
    step: 8,
    actor: "JOURNALIST" as const,
    icon: Newspaper,
    titleAr: "نشر التحقيق النهائي عبر منصة وِصال",
    titleEn: "Final Article Published Exclusively on WESAL",
    summaryAr: "ينشر الصحفي التحقيق النهائي مرفقاً بالصور والبيانات الموثقة في قسم «أبرز القصص المنشورة» مع إمكانية إضافة تحديثات لاحقة موثقة.",
    summaryEn: "The verified investigation goes live in Published Stories, complete with supporting visuals and chronological verified updates.",
    detailAr: "لا يُقبل نشر أي أخبار خارجية أو منقولة؛ كل مقال مرتبط برقم قصة حقيقي مرّ بكامل مسار وِصال.",
    detailEn: "External or scraped articles are never allowed—every published piece links directly to an authentic WESAL workflow.",
  },
  {
    step: 9,
    actor: "CITIZEN" as const,
    icon: BellRing,
    titleAr: "متابعة المواطن لتطور القصة حتى النشر",
    titleEn: "Citizen Tracks Story Progress End-to-End",
    summaryAr: "يتلقى صاحب القصة إشعارات فورية في كل مرحلة، ويتابع شريط تقدم قصته من الإرسال حتى النشر والتحديثات الميدانية.",
    summaryEn: "Citizens receive instant notifications at every milestone and can monitor the complete timeline from submission to impact.",
    detailAr: "من الحكاية الأولى في قرى ومراكز قنا.. إلى خبر موثوق يصنع أثراً حقيقياً في المجتمع.",
    detailEn: "From a single local voice in Qena's villages to credible journalism that creates real civic impact.",
  },
];

export default function HowItWorksPage() {
  const { locale } = useApp();
  const [filter, setFilter] = useState<ActorFilter>("ALL");
  const [expandedStep, setExpandedStep] = useState<number>(1);

  const filtered =
    filter === "ALL" ? JOURNEY_STEPS : JOURNEY_STEPS.filter((s) => s.actor === filter);

  const actorLabels: Record<ActorFilter, { ar: string; en: string }> = {
    ALL: { ar: "جميع المراحل (9)", en: "All 9 Steps" },
    CITIZEN: { ar: "دور صاحب القصة", en: "Citizen Role" },
    MODERATION: { ar: "فريق وِصال والمطابقة", en: "WESAL Moderation" },
    JOURNALIST: { ar: "دور الصحفي الموثق", en: "Verified Journalist" },
  };

  return (
    <div>
      {/* Panoramic Qena Heritage Header */}
      <section className="relative overflow-hidden bg-wesal-petrol-deep text-white pt-14 pb-0">
        <div className="absolute inset-0 opacity-25">
          <img
            src="/images/hero-dendera.jpg"
            alt="محافظة قنا"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-wesal-petrol-deep/90 via-wesal-petrol-deep/85 to-wesal-petrol-deep" />

        <div className="wesal-container relative z-10 pb-12 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-wesal-gold/40 bg-white/10 px-4 py-1 text-xs font-bold text-wesal-gold-light">
            <FileCheck2 className="h-4 w-4 text-wesal-orange" />
            {locale === "ar" ? "من الحكاية إلى الخبر" : "From Story to Journalism"}
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold sm:text-5xl">
            {locale === "ar" ? "كيف تعمل منصة وِصال؟" : "How WESAL Works"}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-wesal-ivory/85 sm:text-base">
            {locale === "ar"
              ? "رحلة تفاعلية شفافة ومحمية الخصوصية تبدأ من المواطن في أي مركز أو قرية بمحافظة قنا وتنتهي بتحقيق صحفي موثق يصل للمجتمع."
              : "A transparent, privacy-first 9-step journey connecting Qena citizens with admin-verified journalists."}
          </p>

          {/* Role Filter Pills */}
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {(Object.keys(actorLabels) as ActorFilter[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition-all ${
                  filter === key
                    ? "bg-wesal-orange text-wesal-charcoal shadow"
                    : "border border-white/25 bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                {locale === "ar" ? actorLabels[key].ar : actorLabels[key].en}
              </button>
            ))}
          </div>
        </div>
        <NileWaveDivider bottomFill="#F8F5ED" />
      </section>

      {/* Interactive 9-Step Timeline */}
      <section className="py-14">
        <div className="wesal-container max-w-4xl">
          <div className="relative space-y-5">
            {filtered.map((item) => {
              const Icon = item.icon;
              const isOpen = expandedStep === item.step;
              const actorTag =
                item.actor === "CITIZEN"
                  ? { ar: "المواطن / صاحب القصة", en: "Citizen", cls: "bg-amber-50 text-amber-800 border-amber-200" }
                  : item.actor === "MODERATION"
                    ? { ar: "فريق وِصال", en: "WESAL Editorial", cls: "bg-teal-50 text-wesal-petrol border-teal-200" }
                    : { ar: "الصحفي الموثق", en: "Verified Journalist", cls: "bg-emerald-50 text-wesal-palm-dark border-emerald-200" };

              return (
                <div
                  key={item.step}
                  onClick={() => setExpandedStep(isOpen ? 0 : item.step)}
                  className={`wesal-card cursor-pointer p-6 transition-all ${
                    isOpen ? "border-wesal-petrol shadow-editorial" : "hover:border-wesal-gold"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-display text-base font-extrabold transition-colors ${
                          isOpen
                            ? "bg-wesal-petrol text-white"
                            : "bg-wesal-ivory-warm text-wesal-petrol border border-wesal-gold/40"
                        }`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="mt-1.5 text-[11px] font-extrabold text-wesal-gold-dark">
                        {locale === "ar" ? `خطوة ${item.step}` : `Step ${item.step}`}
                      </span>
                    </div>

                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-display text-lg font-extrabold text-wesal-charcoal">
                          {locale === "ar" ? item.titleAr : item.titleEn}
                        </h2>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${actorTag.cls}`}
                        >
                          {locale === "ar" ? actorTag.ar : actorTag.en}
                        </span>
                      </div>

                      <p className="mt-2 text-sm leading-relaxed text-wesal-charcoal-muted">
                        {locale === "ar" ? item.summaryAr : item.summaryEn}
                      </p>

                      {isOpen && (
                        <div className="mt-4 rounded-xl border border-wesal-petrol/20 bg-wesal-ivory p-4 text-xs leading-relaxed text-wesal-petrol-deep flex items-start gap-2.5">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-wesal-palm mt-0.5" />
                          <span>{locale === "ar" ? item.detailAr : item.detailEn}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Dual CTA */}
          <div className="mt-12 wesal-card p-8 text-center bg-gradient-to-br from-white to-wesal-ivory-warm border-wesal-gold/60">
            <h3 className="font-display text-xl font-extrabold text-wesal-petrol-deep">
              {locale === "ar" ? "مستعد لتبدأ رحلتك مع وِصال؟" : "Ready to Begin Your WESAL Journey?"}
            </h3>
            <p className="mt-2 text-sm text-wesal-charcoal-muted">
              {locale === "ar"
                ? "سواء كنت مواطناً يحمل قضية محلية أو صحفياً موثقاً تبحث عن تحقيقات من قلب قنا."
                : "Whether you have a Qena story to share or you are a local journalist seeking verified leads."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/submit-story" className="wesal-btn-accent px-6 py-3">
                {locale === "ar" ? "احكِ حكايتك الآن" : "Tell Your Story"}
              </Link>
              <Link href="/journalists/register" className="wesal-btn-primary px-6 py-3">
                {locale === "ar" ? "سجّل كصحفي موثق" : "Register as Journalist"}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
