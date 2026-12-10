"use client";

import React from "react";
import Link from "next/link";
import { BookOpen, Compass, Eye, HeartHandshake, Scale, ShieldCheck, Target, Users } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { NileWaveDivider } from "@/components/NileWaveDivider";

export default function AboutPage() {
  const { locale } = useApp();

  const principles = [
    {
      icon: ShieldCheck,
      arTitle: "التحقق والمصداقية أولاً",
      enTitle: "Verification & Credibility First",
      arDesc: "لا يُنشر أي خبر في وِصال إلا بعد تحقيق صحفي موثق عبر صحفي معتمد، دون نسخ أو نقل من مصادر مجهولة.",
      enDesc: "Every WESAL publication undergoes verified field journalism—never scraped or unverified rumor feeds.",
    },
    {
      icon: Scale,
      arTitle: "الاستقلال التحريري الكامل",
      enTitle: "Strict Editorial Independence",
      arDesc: "لا تُباع الصفة الصحفية ولا تُمنح أولوية للنشر مقابل أي اشتراكات مدفوعة؛ معيارنا الوحيد هو الصالح العام في قنا.",
      enDesc: "Verification is free and editorial prioritization serves public interest alone—never paid placement.",
    },
    {
      icon: HeartHandshake,
      arTitle: "حماية أصحاب القصص والمصادر",
      enTitle: "Citizen & Source Protection",
      arDesc: "نحمي خصوصية المواطنين الذين يشاركون قضايا حساسة، ونوفر قنوات تواصل آمنة وخيار إخفاء الهوية بالكامل.",
      enDesc: "Citizens sharing sensitive local issues enjoy strict privacy controls, anonymized briefs, and encrypted messaging.",
    },
    {
      icon: Compass,
      arTitle: "تركيز خالص على محافظة قنا",
      enTitle: "Dedicated Exclusively to Qena",
      arDesc: "نغطي المراكز التسعة وقرى ونجوع قنا من أبوتشت شمالاً حتى قوص ونقادة جنوباً بروح الهوية القنائية الأصيلة.",
      enDesc: "Covering all 9 centers and villages of Qena Governorate with authentic Upper Egypt journalistic care.",
    },
  ];

  const team = [
    {
      nameAr: "د. طارق عبد الرحمن الشاذلي",
      nameEn: "Dr. Tarek El-Shazly",
      roleAr: "المشرف العام ورئيس لجنة التحقق التحريري",
      roleEn: "Editor-in-Chief & Verification Chair",
    },
    {
      nameAr: "أ. سلمى محمود القناوي",
      nameEn: "Salma El-Qenawy",
      roleAr: "مديرة فريق المراجعة وتوجيه القصص",
      roleEn: "Lead Story Moderation & Routing Manager",
    },
    {
      nameAr: "م. كريم حسن الدندراوي",
      nameEn: "Eng. Karim El-Dendrawi",
      roleAr: "مهندس المنصة وأمن المعلومات وحماية الخصوصية",
      roleEn: "Platform Architecture & Privacy Lead",
    },
  ];

  return (
    <div>
      {/* Heritage Banner */}
      <section className="relative overflow-hidden bg-wesal-petrol-deep text-white pt-14 pb-0">
        <div className="absolute inset-0 opacity-25">
          <img src="/images/hero-dendera.jpg" alt="عن وِصال — قنا" className="h-full w-full object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-l from-wesal-petrol-deep via-wesal-petrol-deep/90 to-wesal-petrol/75" />
        <div className="wesal-container relative z-10 pb-12 max-w-4xl">
          <span className="inline-block rounded-full border border-wesal-gold/40 bg-white/10 px-4 py-1 text-xs font-bold text-wesal-gold-light">
            {locale === "ar" ? "عن منصة وِصال | WESAL" : "About WESAL Platform"}
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold sm:text-5xl">
            {locale === "ar" ? "من الحكاية إلى الخبر.. صحافة محلية تصنع أثراً في قنا" : "From Story to Journalism Across Qena Governorate"}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-wesal-ivory/85 sm:text-base">
            {locale === "ar"
              ? "وِصال ليست موقع أخبار تقليدياً، بل منظومة صحفية رقمية تفاعلية أُنشئت خصيصاً لمحافظة قنا لتكون الجسر الآمن والمهني بين صوت المواطن القنائي والصحفي الموثّق."
              : "WESAL is not a generic news portal—it is an interactive local journalism ecosystem purpose-built to connect Qena citizens safely with verified journalists."}
          </p>
        </div>
        <NileWaveDivider bottomFill="#F8F5ED" />
      </section>

      <div className="wesal-container py-14 space-y-14">
        {/* Vision, Mission, Objectives */}
        <div className="grid gap-6 md:grid-cols-3">
          <div className="wesal-card p-6 border-t-4 border-t-wesal-petrol">
            <Eye className="h-7 w-7 text-wesal-petrol" />
            <h2 className="mt-4 font-display text-xl font-extrabold text-wesal-petrol-deep">
              {locale === "ar" ? "رؤيتنا" : "Our Vision"}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-wesal-charcoal-muted">
              {locale === "ar"
                ? "بناء النموذج الرائد للصحافة المحلية التشاركية الموثوقة في صعيد مصر، حيث تصل كل قضية حقيقية وكل قصة نجاح من قرى ومدن قنا إلى النور بمهنية وشفافية."
                : "To pioneer trustworthy participatory local journalism in Upper Egypt, ensuring every authentic voice in Qena reaches society responsibly."}
            </p>
          </div>

          <div className="wesal-card p-6 border-t-4 border-t-wesal-palm">
            <Target className="h-7 w-7 text-wesal-palm" />
            <h2 className="mt-4 font-display text-xl font-extrabold text-wesal-petrol-deep">
              {locale === "ar" ? "رسالتنا" : "Our Mission"}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-wesal-charcoal-muted">
              {locale === "ar"
                ? "تمكين المواطنين في قنا من إيصال قضاياهم ومبادراتهم بأمان، وتزويد الصحفيين الموثقين بأدوات ذكية للوصول إلى المصادر الميدانية وإنتاج تحقيقات عالية المصداقية."
                : "Empowering Qena citizens to safely submit stories while equipping verified journalists with smart matching, secure communication, and editorial tools."}
            </p>
          </div>

          <div className="wesal-card p-6 border-t-4 border-t-wesal-gold">
            <BookOpen className="h-7 w-7 text-wesal-gold-dark" />
            <h2 className="mt-4 font-display text-xl font-extrabold text-wesal-petrol-deep">
              {locale === "ar" ? "لماذا وِصال؟" : "Why WESAL Exists"}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-wesal-charcoal-muted">
              {locale === "ar"
                ? "كثيراً ما تضيع القضايا المحلية المهمة في ضجيج منصات التواصل دون تحقق، بينما يبحث الصحفيون الجادون عن قصص حقيقية موثقة. وِصال تسد هذه الفجوة."
                : "Vital local issues often get lost in unverified social media noise while serious reporters seek real field leads. WESAL bridges this gap."}
            </p>
          </div>
        </div>

        {/* Editorial Principles & Verification Standards */}
        <div>
          <h2 className="font-display text-2xl font-extrabold text-wesal-petrol-deep mb-6">
            {locale === "ar" ? "المبادئ التحريرية ومعايير التوثيق والمصداقية" : "Editorial Principles & Verification Standards"}
          </h2>
          <div className="grid gap-5 md:grid-cols-2">
            {principles.map((p, idx) => {
              const Icon = p.icon;
              return (
                <div key={idx} className="wesal-card p-6 flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-wesal-petrol/10 text-wesal-petrol">
                    <Icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-extrabold text-wesal-charcoal">
                      {locale === "ar" ? p.arTitle : p.enTitle}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-wesal-charcoal-muted">
                      {locale === "ar" ? p.arDesc : p.enDesc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Team Information */}
        <div>
          <h2 className="font-display text-2xl font-extrabold text-wesal-petrol-deep mb-6 flex items-center gap-2">
            <Users className="h-6 w-6 text-wesal-petrol" />
            <span>{locale === "ar" ? "فريق إدارة وتحرير وِصال" : "WESAL Editorial & Platform Team"}</span>
          </h2>
          <div className="grid gap-5 md:grid-cols-3">
            {team.map((member, idx) => (
              <div key={idx} className="wesal-card p-6 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-nile-gradient font-display text-xl font-extrabold text-white">
                  {(locale === "ar" ? member.nameAr : member.nameEn).slice(0, 1)}
                </div>
                <h3 className="mt-4 font-display text-base font-extrabold text-wesal-petrol-deep">
                  {locale === "ar" ? member.nameAr : member.nameEn}
                </h3>
                <p className="mt-1 text-xs text-wesal-charcoal-muted">
                  {locale === "ar" ? member.roleAr : member.roleEn}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="wesal-card p-8 text-center bg-wesal-ivory-warm border-wesal-gold/60">
          <h3 className="font-display text-xl font-extrabold text-wesal-petrol-deep">
            {locale === "ar" ? "شارك في دعم الصحافة المحلية الموثوقة في قنا" : "Support Trusted Local Journalism in Qena"}
          </h3>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/submit-story" className="wesal-btn-accent">{locale === "ar" ? "احكِ حكايتك" : "Tell Your Story"}</Link>
            <Link href="/journalists/register" className="wesal-btn-primary">{locale === "ar" ? "انضم كصحفي" : "Join as Journalist"}</Link>
            <Link href="/contact" className="wesal-btn-outline">{locale === "ar" ? "تواصل معنا" : "Contact Us"}</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
