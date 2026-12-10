"use client";

import React from "react";
import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { WesalLogo } from "./WesalLogo";
import { useApp } from "./AppProvider";

export function Footer() {
  const { locale, t } = useApp();

  return (
    <footer className="mt-auto bg-wesal-petrol-deep text-wesal-ivory">
      {/* Decorative sandy gold / palm green accent strip */}
      <div className="h-1.5 w-full bg-gradient-to-r from-wesal-gold via-wesal-palm to-wesal-turquoise" />

      <div className="wesal-container py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="space-y-4">
            <WesalLogo variant="dark" locale={locale} showTagline />
            <p className="text-sm leading-relaxed text-wesal-ivory/80">
              {t.footer.aboutText}
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-wesal-gold/40 bg-wesal-petrol/40 px-3.5 py-1.5 text-xs font-semibold text-wesal-gold-light">
              <ShieldCheck className="h-4 w-4 text-wesal-orange" />
              <span>{t.brand.slogan}</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="mb-4 text-sm font-bold text-wesal-gold-light">
              {t.footer.quickLinks}
            </h3>
            <ul className="space-y-2.5 text-sm text-wesal-ivory/80">
              <li>
                <Link href="/stories" className="hover:text-wesal-orange transition-colors">
                  {t.nav.publishedStories}
                </Link>
              </li>
              <li>
                <Link href="/waiting-stories" className="hover:text-wesal-orange transition-colors">
                  {t.nav.waitingStories}
                </Link>
              </li>
              <li>
                <Link href="/journalists" className="hover:text-wesal-orange transition-colors">
                  {t.nav.journalists}
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-wesal-orange transition-colors">
                  {t.nav.howItWorks}
                </Link>
              </li>
            </ul>
          </div>

          {/* Participation & Platform */}
          <div>
            <h3 className="mb-4 text-sm font-bold text-wesal-gold-light">
              {t.footer.platform}
            </h3>
            <ul className="space-y-2.5 text-sm text-wesal-ivory/80">
              <li>
                <Link href="/submit-story" className="hover:text-wesal-orange transition-colors">
                  {t.nav.submitStory}
                </Link>
              </li>
              <li>
                <Link href="/journalists/register" className="hover:text-wesal-orange transition-colors">
                  {t.nav.joinJournalists}
                </Link>
              </li>
              <li>
                <Link href="/subscriptions" className="hover:text-wesal-orange transition-colors">
                  {t.nav.subscriptions}
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-wesal-orange transition-colors">
                  {t.nav.about}
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Qena Newsroom Contact */}
          <div>
            <h3 className="mb-4 text-sm font-bold text-wesal-gold-light">
              {t.footer.legal}
            </h3>
            <ul className="space-y-2.5 text-sm text-wesal-ivory/80 mb-5">
              <li>
                <Link href="/privacy" className="hover:text-wesal-orange transition-colors">
                  {t.footer.privacy}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-wesal-orange transition-colors">
                  {t.footer.terms}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-wesal-orange transition-colors">
                  {t.footer.contact}
                </Link>
              </li>
            </ul>

            <div className="space-y-2 border-t border-white/10 pt-4 text-xs text-wesal-ivory/75">
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-wesal-gold" />
                <span>{locale === "ar" ? "محافظة قنا — جمهورية مصر العربية" : "Qena Governorate, Egypt"}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-wesal-gold" />
                <span>desk@wesal-qena.eg</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-wesal-gold" />
                <span dir="ltr">+20 96 533 0190</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-wesal-ivory/65 sm:flex-row">
          <p>© {new Date().getFullYear()} {t.footer.rights}</p>
          <p className="text-wesal-gold-light/90">
            {locale === "ar"
              ? "منصة صحافة محلية مستقلة • من الحكاية إلى الخبر"
              : "Independent Local Journalism Platform • From Story to Journalism"}
          </p>
        </div>
      </div>
    </footer>
  );
}
