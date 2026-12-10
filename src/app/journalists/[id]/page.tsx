"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Calendar, ExternalLink, Mail, MapPin, Newspaper, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { formatDateLocalized } from "@/lib/i18n";

interface JournalistProfileDetail {
  id: string;
  fullName: string;
  mediaOrganization: string;
  professionalTitle: string;
  credentialsSummary: string | null;
  bio: string | null;
  yearsOfExperience: number;
  verifiedAt: string | null;
  isAvailable: boolean;
  publicEmail: string | null;
  portfolioLinks: Array<{ title: string; url: string }>;
  specialties: Array<{ id: string; nameAr: string; nameEn: string }>;
  coverageAreas: Array<{ id: string; nameAr: string; nameEn: string }>;
  publishedArticles: Array<{
    id: string;
    slug: string;
    title: string;
    summary: string;
    featuredImageUrl: string | null;
    publishedAt: string;
    category: { nameAr: string; nameEn: string };
    area: { nameAr: string; nameEn: string };
  }>;
}

export default function JournalistProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { locale } = useApp();
  const [journalist, setJournalist] = useState<JournalistProfileDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/journalists/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setJournalist(d?.journalist ?? null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="wesal-container py-16 max-w-4xl">
        <div className="wesal-card h-72 animate-pulse bg-wesal-ivory-warm" />
      </div>
    );
  }

  if (!journalist) {
    return (
      <div className="wesal-container py-16 max-w-xl text-center">
        <div className="wesal-card p-10">
          <h1 className="font-display text-xl font-bold text-wesal-petrol">
            {locale === "ar" ? "ملف الصحفي غير موجود" : "Journalist Profile Not Found"}
          </h1>
          <Link href="/journalists" className="wesal-btn-primary mt-5">
            {locale === "ar" ? "العودة لدليل الصحفيين" : "Back to Directory"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="wesal-container py-10 sm:py-14 max-w-5xl space-y-8">
      {/* Header Profile Card */}
      <div className="wesal-card p-6 sm:p-8 border-wesal-petrol/25">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-nile-gradient font-display text-3xl font-extrabold text-white shadow-editorial">
            {journalist.fullName.replace(/^أ\.\s*/, "").slice(0, 1)}
          </div>
          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-extrabold text-wesal-petrol-deep sm:text-3xl">
                {journalist.fullName}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-wesal-palm/15 border border-wesal-palm/30 px-3 py-1 text-xs font-bold text-wesal-palm-dark">
                <ShieldCheck className="h-4 w-4" />
                {locale === "ar" ? "صحفي موثّق في وِصال" : "WESAL Verified Journalist"}
              </span>
            </div>

            <p className="text-sm font-bold text-wesal-charcoal">
              {journalist.professionalTitle}
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-wesal-charcoal-muted">
              <span className="inline-flex items-center gap-1.5 font-semibold text-wesal-petrol">
                <Building2 className="h-4 w-4 text-wesal-gold-dark" />
                {journalist.mediaOrganization}
              </span>
              {journalist.yearsOfExperience > 0 && (
                <span>
                  {journalist.yearsOfExperience} {locale === "ar" ? "سنوات خبرة" : "years experience"}
                </span>
              )}
              {journalist.publicEmail && (
                <a
                  href={`mailto:${journalist.publicEmail}`}
                  className="inline-flex items-center gap-1 font-semibold text-wesal-petrol hover:underline"
                >
                  <Mail className="h-3.5 w-3.5" />
                  {journalist.publicEmail}
                </a>
              )}
            </div>

            {journalist.bio && (
              <p className="text-sm leading-relaxed text-wesal-charcoal/90">{journalist.bio}</p>
            )}

            <div className="grid gap-4 pt-2 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold text-wesal-charcoal-muted mb-2">
                  {locale === "ar" ? "التخصصات الصحفية:" : "Specialties:"}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {journalist.specialties.map((s) => (
                    <span key={s.id} className="rounded-full bg-wesal-petrol/10 px-3 py-1 text-xs font-bold text-wesal-petrol">
                      {locale === "ar" ? s.nameAr : s.nameEn}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-wesal-charcoal-muted mb-2">
                  {locale === "ar" ? "نطاق التغطية في قنا:" : "Qena Coverage Areas:"}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {journalist.coverageAreas.map((a) => (
                    <span key={a.id} className="inline-flex items-center gap-1 rounded-full bg-wesal-ivory-warm px-3 py-1 text-xs font-semibold">
                      <MapPin className="h-3 w-3 text-wesal-gold-dark" />
                      {locale === "ar" ? a.nameAr : a.nameEn}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {journalist.portfolioLinks.length > 0 && (
              <div className="pt-2">
                <p className="text-xs font-bold text-wesal-charcoal-muted mb-1.5">
                  {locale === "ar" ? "نماذج أعمال سابقة:" : "External Portfolio:"}
                </p>
                <div className="flex flex-wrap gap-2">
                  {journalist.portfolioLinks.map((pl, idx) => (
                    <a
                      key={idx}
                      href={pl.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-wesal-border bg-white px-3 py-1 text-xs font-semibold text-wesal-petrol hover:border-wesal-petrol"
                    >
                      <span>{pl.title}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Published WESAL Articles by this Journalist */}
      <div>
        <h2 className="font-display text-xl font-extrabold text-wesal-petrol-deep flex items-center gap-2 mb-5">
          <Newspaper className="h-5 w-5 text-wesal-petrol" />
          <span>
            {locale === "ar"
              ? `تحقيقات ${journalist.fullName} المنشورة عبر وِصال (${journalist.publishedArticles.length})`
              : `Published WESAL Articles (${journalist.publishedArticles.length})`}
          </span>
        </h2>

        {journalist.publishedArticles.length === 0 ? (
          <div className="wesal-card p-8 text-center text-sm text-wesal-charcoal-muted">
            {locale === "ar" ? "لا توجد تحقيقات منشورة عبر المنصة بعد." : "No WESAL articles published yet."}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {journalist.publishedArticles.map((art) => (
              <Link key={art.id} href={`/stories/${art.slug}`} className="group wesal-card-hover overflow-hidden flex flex-col">
                <div className="aspect-[16/9] w-full overflow-hidden bg-wesal-ivory-warm">
                  <img
                    src={art.featuredImageUrl || "/images/hero-dendera.jpg"}
                    alt={art.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 text-xs text-wesal-charcoal-muted">
                    <span className="font-bold text-wesal-petrol">
                      {locale === "ar" ? art.category.nameAr : art.category.nameEn}
                    </span>
                    <span>•</span>
                    <span>{locale === "ar" ? art.area.nameAr : art.area.nameEn}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDateLocalized(art.publishedAt, locale)}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-extrabold text-wesal-charcoal group-hover:text-wesal-petrol">
                    {art.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-xs text-wesal-charcoal-muted">{art.summary}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
