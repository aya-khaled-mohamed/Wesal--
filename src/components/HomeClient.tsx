"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Compass,
  FileSearch,
  Lock,
  MapPin,
  Megaphone,
  MessageSquare,
  Newspaper,
  PenTool,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { NileWaveDivider } from "./NileWaveDivider";
import { CategoryIcon, PriorityBadge } from "./StatusBadges";
import { QenaInteractiveMap, type QenaAreaSummary } from "./QenaInteractiveMap";
import { formatDateLocalized } from "@/lib/i18n";

interface HomeClientProps {
  categories: Array<{
    id: string;
    slug: string;
    nameAr: string;
    nameEn: string;
    iconName: string;
    colorHex: string;
  }>;
  areas: QenaAreaSummary[];
  articles: Array<{
    id: string;
    slug: string;
    title: string;
    summary: string;
    featuredImageUrl: string | null;
    publishedAt: string;
    category: { slug: string; nameAr: string; nameEn: string; colorHex: string };
    area: { slug: string; nameAr: string; nameEn: string };
    journalistName: string;
    journalistOrg: string;
  }>;
  waitingStories: Array<{
    id: string;
    trackingCode: string;
    title: string;
    summary: string;
    priority: string;
    isConfidential: boolean;
    submittedAt: string;
    category: { slug: string; nameAr: string; nameEn: string; iconName: string };
    area: { slug: string; nameAr: string; nameEn: string };
  }>;
  stats: {
    verifiedJournalists: number;
    submittedStories: number;
    publishedInvestigations: number;
    coveredAreas: number;
  };
}

export function HomeClient({
  categories,
  areas,
  articles,
  waitingStories,
  stats,
}: HomeClientProps) {
  const { locale, dir, t } = useApp();
  const ArrowIcon = dir === "rtl" ? ArrowLeft : ArrowRight;

  const quickSteps = [
    {
      num: "01",
      icon: Send,
      arTitle: "أرسل قصتك بأمان",
      enTitle: "Submit Safely",
      arDesc: "شارك حكايتك أو مشكلتك المحلية مع خيار حماية الهوية بالكامل.",
      enDesc: "Share your local issue or story with optional confidentiality.",
    },
    {
      num: "02",
      icon: ShieldCheck,
      arTitle: "مراجعة فريق وِصال",
      enTitle: "Editorial Review",
      arDesc: "يفحص فريق التحرير القصة للتحقق من الجدية وحماية البيانات الخاصة.",
      enDesc: "Moderators verify integrity and protect private citizen details.",
    },
    {
      num: "03",
      icon: Sparkles,
      arTitle: "مطابقة ذكية للصحفي",
      enTitle: "Smart Matching",
      arDesc: "نرشّح القصة للصحفي الموثق الأنسب حسب التخصص والمركز في قنا.",
      enDesc: "Intelligent matching connects your story to verified Qena beat reporters.",
    },
    {
      num: "04",
      icon: MessageSquare,
      arTitle: "تواصل وتحقيق ميداني",
      enTitle: "Verified Investigation",
      arDesc: "يتواصل الصحفي معك عبر مركز الرسائل الآمن لإجراء التحقيق والتوثيق.",
      enDesc: "Secure communication and field fact-checking by verified journalists.",
    },
    {
      num: "05",
      icon: Newspaper,
      arTitle: "نشر القصة للجميع",
      enTitle: "Publish to Community",
      arDesc: "تصل الحكاية إلى النور في تحقيق صحفي احترافي يخدم أهالي قنا.",
      enDesc: "Credible journalism reaches Qena's community with verified updates.",
    },
  ];

  return (
    <div className="overflow-x-hidden">
      {/* =================================================================== */}
      {/* HERO SECTION — Qena Dendera Heritage + Dual Distinctive CTA Cards    */}
      {/* =================================================================== */}
      <section className="relative overflow-hidden bg-wesal-ivory-warm pt-10 pb-0 sm:pt-14">
        {/* Background Dendera Temple Image with Soft Ivory Editorial Overlay */}
        <div className="absolute inset-0 z-0">
          <img
            src="/images/hero-dendera.jpg"
            alt="معبد دندرة — محافظة قنا"
            className="h-full w-full object-cover object-center opacity-45 sm:opacity-55"
          />
          <div
            className={`absolute inset-0 ${
              dir === "rtl"
                ? "bg-gradient-to-l from-[#F8F5ED] via-[#F8F5ED]/90 to-[#F8F5ED]/35"
                : "bg-gradient-to-r from-[#F8F5ED] via-[#F8F5ED]/90 to-[#F8F5ED]/35"
            }`}
          />
        </div>

        <div className="wesal-container relative z-10 pb-12 sm:pb-16">
          <div className="max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="inline-flex items-center gap-2 rounded-full border border-wesal-gold/60 bg-white/85 px-4 py-1.5 text-xs font-bold text-wesal-petrol shadow-sm backdrop-blur"
            >
              <Compass className="h-3.5 w-3.5 text-wesal-orange" />
              <span>{t.hero.badge}</span>
              <span className="text-wesal-gold">•</span>
              <span className="text-wesal-palm">{t.brand.tagline}</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="mt-5 font-display text-4xl font-extrabold leading-tight tracking-tight text-wesal-petrol-deep sm:text-5xl lg:text-6xl"
            >
              {t.hero.headline}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.16 }}
              className="mt-4 max-w-2xl text-base leading-relaxed text-wesal-charcoal/90 sm:text-lg"
            >
              {t.hero.subtext}
            </motion.p>

            {/* Two Distinctive Editorial CTA Cards */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24 }}
              className="mt-8 grid gap-4 sm:grid-cols-2"
            >
              {/* CTA Card 1: Citizen — احكِ حكايتك */}
              <Link
                href="/submit-story"
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-wesal-gold/60 bg-white/95 p-6 shadow-editorial transition-all duration-300 hover:-translate-y-1 hover:border-wesal-orange hover:shadow-editorial-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block rounded-full bg-wesal-orange/15 px-2.5 py-0.5 text-[11px] font-bold text-wesal-orange-dark">
                      {locale === "ar" ? "للمواطنين وأصحاب القصص" : "For Citizens & Story Owners"}
                    </span>
                    <h2 className="mt-2 font-display text-xl font-extrabold text-wesal-petrol-deep group-hover:text-wesal-petrol">
                      {t.hero.ctaCitizenTitle}
                    </h2>
                  </div>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-wesal-orange/15 text-wesal-orange-dark group-hover:bg-wesal-orange group-hover:text-white transition-colors">
                    <Megaphone className="h-6 w-6" />
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-wesal-charcoal-muted">
                  {t.hero.ctaCitizenDesc}
                </p>
                <div className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-wesal-petrol">
                  <span>{locale === "ar" ? "ابدأ إرسال قصتك الآن" : "Start Your Submission"}</span>
                  <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                </div>
              </Link>

              {/* CTA Card 2: Journalist — اكتشف قصتك القادمة */}
              <Link
                href="/journalists/register"
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-wesal-petrol bg-gradient-to-br from-wesal-petrol-deep via-wesal-petrol to-wesal-turquoise p-6 text-white shadow-editorial transition-all duration-300 hover:-translate-y-1 hover:shadow-editorial-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-wesal-gold-light">
                      {locale === "ar" ? "للصحفيين الموثقين بقنا" : "For Verified Journalists"}
                    </span>
                    <h2 className="mt-2 font-display text-xl font-extrabold text-white">
                      {t.hero.ctaJournalistTitle}
                    </h2>
                  </div>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-wesal-orange group-hover:bg-wesal-orange group-hover:text-wesal-charcoal transition-colors">
                    <PenTool className="h-6 w-6" />
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-wesal-ivory/85">
                  {t.hero.ctaJournalistDesc}
                </p>
                <div className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-wesal-gold-light">
                  <span>{locale === "ar" ? "انضم لشبكة الصحفيين" : "Join Verified Network"}</span>
                  <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                </div>
              </Link>
            </motion.div>
          </div>
        </div>

        {/* Sweeping Nile River Heritage Wave */}
        <NileWaveDivider bottomFill="#F8F5ED" />
      </section>

      {/* =================================================================== */}
      {/* CATEGORY QUICK RIBBON (All 11 Qena Local Story Categories)          */}
      {/* =================================================================== */}
      <section className="py-6 border-b border-wesal-border/70 bg-wesal-ivory">
        <div className="wesal-container">
          <div className="flex gap-2.5 overflow-x-auto pb-2 no-scrollbar">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/stories?category=${cat.slug}`}
                className="flex shrink-0 items-center gap-2 rounded-full border border-wesal-border bg-white px-4 py-2 text-xs font-bold text-wesal-charcoal shadow-sm transition-all hover:border-wesal-petrol hover:bg-wesal-petrol hover:text-white"
              >
                <CategoryIcon name={cat.iconName} className="h-3.5 w-3.5 text-wesal-petrol group-hover:text-white" />
                <span>{locale === "ar" ? cat.nameAr : cat.nameEn}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION A: أبرز ما وصل إلى النور (Strictly WESAL Published Only!)    */}
      {/* =================================================================== */}
      <section className="py-16">
        <div className="wesal-container">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-wesal-palm">
                <CheckCircle2 className="h-4 w-4" />
                {t.common.wesalVerifiedWorkflow}
              </span>
              <h2 className="mt-1.5 font-display text-2xl font-extrabold text-wesal-petrol-deep sm:text-3xl">
                {t.home.publishedTitle}
              </h2>
              <p className="mt-1 text-sm text-wesal-charcoal-muted">
                {t.home.publishedSubtitle}
              </p>
            </div>
            <Link href="/stories" className="wesal-btn-outline shrink-0 text-xs">
              <span>{t.home.viewAll}</span>
              <ArrowIcon className="h-4 w-4" />
            </Link>
          </div>

          {articles.length === 0 ? (
            <div className="mt-8 wesal-card p-10 text-center text-sm text-wesal-charcoal-muted">
              {t.home.noPublishedYet}
            </div>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {articles.map((article) => (
                <Link
                  key={article.id}
                  href={`/stories/${article.slug}`}
                  className="group wesal-card-hover flex flex-col overflow-hidden"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-wesal-ivory-warm">
                    <img
                      src={article.featuredImageUrl || "/images/hero-dendera.jpg"}
                      alt={article.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute top-3 start-3 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-wesal-petrol/90 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">
                        {locale === "ar" ? article.category.nameAr : article.category.nameEn}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-wesal-charcoal-muted">
                      <MapPin className="h-3.5 w-3.5 text-wesal-gold-dark" />
                      <span>{locale === "ar" ? article.area.nameAr : article.area.nameEn}</span>
                      <span>•</span>
                      <Calendar className="h-3 w-3" />
                      <span>{formatDateLocalized(article.publishedAt, locale)}</span>
                    </div>

                    <h3 className="mt-2.5 line-clamp-2 font-display text-base font-bold leading-snug text-wesal-charcoal group-hover:text-wesal-petrol">
                      {article.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-wesal-charcoal-muted">
                      {article.summary}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-wesal-border/70 pt-3">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-wesal-petrol">
                        <UserCheck className="h-3.5 w-3.5 text-wesal-palm" />
                        <span className="truncate max-w-[155px]">{article.journalistName}</span>
                      </div>
                      <ArrowIcon className="h-4 w-4 text-wesal-gold-dark transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION B: قصص تبحث عن صحفي (Anonymized Approved Leads)              */}
      {/* =================================================================== */}
      <section className="py-16 bg-wesal-ivory-warm/70 border-y border-wesal-border/80">
        <div className="wesal-container">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-wesal-orange-dark">
                <FileSearch className="h-4 w-4" />
                {locale === "ar" ? "معتمدة ومحمية الخصوصية" : "Approved & Privacy-Protected"}
              </span>
              <h2 className="mt-1.5 font-display text-2xl font-extrabold text-wesal-petrol-deep sm:text-3xl">
                {t.home.waitingTitle}
              </h2>
              <p className="mt-1 text-sm text-wesal-charcoal-muted">
                {t.home.waitingSubtitle}
              </p>
            </div>
            <Link href="/waiting-stories" className="wesal-btn-primary shrink-0 text-xs">
              <span>{locale === "ar" ? "تصفح جميع القصص المتاحة" : "Browse Waiting Stories"}</span>
              <ArrowIcon className="h-4 w-4" />
            </Link>
          </div>

          {waitingStories.length === 0 ? (
            <div className="mt-8 wesal-card p-10 text-center text-sm text-wesal-charcoal-muted">
              {t.home.noWaitingYet}
            </div>
          ) : (
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {waitingStories.map((story) => (
                <div
                  key={story.id}
                  className="wesal-card-hover flex flex-col justify-between p-6"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-wesal-petrol/10 px-2.5 py-0.5 text-xs font-bold text-wesal-petrol">
                          <CategoryIcon name={story.category.iconName} className="h-3.5 w-3.5" />
                          {locale === "ar" ? story.category.nameAr : story.category.nameEn}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-wesal-ivory-warm px-2.5 py-0.5 text-xs font-semibold text-wesal-charcoal">
                          <MapPin className="h-3 w-3 text-wesal-gold-dark" />
                          {locale === "ar" ? story.area.nameAr : story.area.nameEn}
                        </span>
                      </div>
                      <PriorityBadge priority={story.priority} locale={locale} />
                    </div>

                    <h3 className="mt-3.5 font-display text-lg font-bold text-wesal-charcoal">
                      {story.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-wesal-charcoal-muted">
                      {story.summary}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-wesal-border/70 pt-4">
                    <div className="flex items-center gap-3 text-xs text-wesal-charcoal-muted">
                      <span>{formatDateLocalized(story.submittedAt, locale)}</span>
                      {story.isConfidential && (
                        <span className="inline-flex items-center gap-1 font-semibold text-wesal-palm">
                          <Lock className="h-3.5 w-3.5" />
                          {t.common.confidentialBadge}
                        </span>
                      )}
                    </div>
                    <Link
                      href={`/waiting-stories/${story.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-wesal-petrol hover:text-wesal-orange-dark"
                    >
                      <span>{locale === "ar" ? "عرض القصة وطلب المتابعة" : "Inspect & Request Follow-Up"}</span>
                      <ArrowIcon className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION C: من قلب قنا (Interactive Qena Governorate Map)            */}
      {/* =================================================================== */}
      <section className="py-16">
        <div className="wesal-container">
          <div className="mb-8 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-wesal-gold-dark">
              <MapPin className="h-4 w-4" />
              {locale === "ar" ? "التغطية الجغرافية لمحافظة قنا" : "Qena Governorate Coverage"}
            </span>
            <h2 className="mt-1.5 font-display text-2xl font-extrabold text-wesal-petrol-deep sm:text-3xl">
              {t.home.heartOfQenaTitle}
            </h2>
            <p className="mt-1 text-sm text-wesal-charcoal-muted">
              {t.home.heartOfQenaSubtitle}
            </p>
          </div>

          <QenaInteractiveMap areas={areas} locale={locale} />
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION D: كيف تعمل وصال؟ (Visual Editorial Journey Preview)        */}
      {/* =================================================================== */}
      <section className="py-16 bg-wesal-ivory-warm/70 border-y border-wesal-border/80">
        <div className="wesal-container">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="font-display text-2xl font-extrabold text-wesal-petrol-deep sm:text-3xl">
              {t.home.howItWorksTitle}
            </h2>
            <p className="mt-2 text-sm text-wesal-charcoal-muted">
              {t.home.howItWorksSubtitle}
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {quickSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="wesal-card relative p-5 text-center flex flex-col items-center"
                >
                  <span className="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-wesal-petrol text-xs font-extrabold text-white">
                    {step.num}
                  </span>
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-wesal-ivory-warm text-wesal-petrol border border-wesal-gold/40">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-sm font-bold text-wesal-charcoal">
                    {locale === "ar" ? step.arTitle : step.enTitle}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-wesal-charcoal-muted">
                    {locale === "ar" ? step.arDesc : step.enDesc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-8 text-center">
            <Link href="/how-it-works" className="wesal-btn-primary">
              <span>{locale === "ar" ? "استعرض الرحلة الكاملة بالتفصيل (9 مراحل)" : "Explore Full 9-Step Interactive Guide"}</span>
              <ArrowIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION E: أرقام وصال (100% Live Database Statistics Only)           */}
      {/* =================================================================== */}
      <section className="py-16">
        <div className="wesal-container">
          <div className="rounded-3xl bg-nile-gradient p-8 sm:p-12 text-white shadow-editorial-lg relative overflow-hidden">
            <div className="absolute inset-0 qena-pattern-strip opacity-30" />
            <div className="relative z-10">
              <div className="text-center max-w-2xl mx-auto">
                <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
                  {t.home.statsTitle}
                </h2>
                <p className="mt-2 text-sm text-wesal-ivory/80">
                  {t.home.statsSubtitle}
                </p>
              </div>

              <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                  { value: stats.verifiedJournalists, label: t.home.statJournalists },
                  { value: stats.submittedStories, label: t.home.statSubmitted },
                  { value: stats.publishedInvestigations, label: t.home.statPublished },
                  { value: stats.coveredAreas, label: t.home.statAreas },
                ].map((stat, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-white/15 bg-white/10 p-6 text-center backdrop-blur-sm"
                  >
                    <div className="font-display text-4xl font-extrabold text-wesal-orange sm:text-5xl">
                      {stat.value}
                    </div>
                    <div className="mt-2 text-sm font-semibold text-wesal-ivory">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION F: دعوة للانضمام                                             */}
      {/* =================================================================== */}
      <section className="pb-16">
        <div className="wesal-container">
          <div className="wesal-card p-8 sm:p-10 flex flex-col items-center justify-between gap-6 border-wesal-gold/60 bg-gradient-to-br from-white to-wesal-ivory-warm lg:flex-row">
            <div className="max-w-2xl text-center lg:text-start">
              <h2 className="font-display text-2xl font-extrabold text-wesal-petrol-deep">
                {t.home.joinBannerTitle}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-wesal-charcoal-muted">
                {t.home.joinBannerDesc}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
              <Link href="/submit-story" className="wesal-btn-accent px-6 py-3">
                {t.nav.submitStory}
              </Link>
              <Link href="/journalists/register" className="wesal-btn-primary px-6 py-3">
                {t.nav.joinJournalists}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
