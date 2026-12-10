"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PenSquare,
  ShieldCheck,
  X,
} from "lucide-react";
import { WesalLogo } from "./WesalLogo";
import { useApp } from "./AppProvider";

export function Navbar() {
  const { locale, toggleLocale, t, user, unreadNotifications, unreadMessages, logout } = useApp();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/how-it-works", label: t.nav.howItWorks },
    { href: "/stories", label: t.nav.publishedStories },
    { href: "/waiting-stories", label: t.nav.waitingStories },
    { href: "/journalists", label: t.nav.journalists },
    { href: "/subscriptions", label: t.nav.subscriptions },
    { href: "/about", label: t.nav.about },
  ];

  const dashboardHref =
    user?.role === "ADMIN" || user?.role === "MODERATOR"
      ? "/dashboard/admin"
      : user?.role === "JOURNALIST"
        ? "/dashboard/journalist"
        : "/dashboard/citizen";

  return (
    <header className="sticky top-0 z-40 border-b border-wesal-border/90 bg-wesal-ivory-card/95 backdrop-blur-md">
      {/* Subtle heritage top accent line */}
      <div className="h-1 w-full bg-gradient-to-r from-wesal-petrol via-wesal-turquoise via-50% to-wesal-gold" />

      <div className="wesal-container">
        <div className="flex h-20 items-center justify-between gap-3">
          {/* Brand Logo */}
          <Link href="/" className="shrink-0 focus:outline-none">
            <WesalLogo locale={locale} size="md" />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden xl:flex items-center gap-0.5" aria-label="Main Navigation">
            {navLinks.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-semibold transition-colors ${
                    active
                      ? "bg-wesal-petrol/10 text-wesal-petrol"
                      : "text-wesal-charcoal/85 hover:bg-wesal-ivory-warm hover:text-wesal-petrol"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right/Left Actions */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Language Switcher */}
            <button
              type="button"
              onClick={toggleLocale}
              className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-wesal-border bg-white px-2.5 py-2 text-xs font-bold text-wesal-charcoal transition-colors hover:border-wesal-petrol hover:text-wesal-petrol"
              title={locale === "ar" ? "Switch to English (LTR)" : "التبديل إلى العربية"}
            >
              <Globe className="h-3.5 w-3.5 text-wesal-petrol" />
              <span>{locale === "ar" ? "EN" : "عربي"}</span>
            </button>

            {user ? (
              <div className="hidden sm:flex items-center gap-1.5">
                <Link
                  href="/messages"
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-wesal-border bg-white text-wesal-charcoal hover:border-wesal-petrol hover:text-wesal-petrol"
                  title={t.nav.messages}
                >
                  <MessageSquare className="h-4 w-4" />
                  {unreadMessages > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-wesal-orange px-1 text-[10px] font-extrabold text-wesal-charcoal">
                      {unreadMessages}
                    </span>
                  )}
                </Link>

                <Link
                  href={`${dashboardHref}?tab=notifications`}
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-wesal-border bg-white text-wesal-charcoal hover:border-wesal-petrol hover:text-wesal-petrol"
                  title={locale === "ar" ? "الإشعارات" : "Notifications"}
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-wesal-palm px-1 text-[10px] font-extrabold text-white">
                      {unreadNotifications}
                    </span>
                  )}
                </Link>

                <Link href={dashboardHref} className="wesal-btn-primary whitespace-nowrap py-2 px-3 text-xs">
                  {user.role === "ADMIN" || user.role === "MODERATOR" ? (
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                  ) : (
                    <LayoutDashboard className="h-4 w-4 shrink-0" />
                  )}
                  <span className="max-w-[110px] truncate">
                    {user.fullName.replace(/^(أ\.|د\.|م\.|Dr\.|Eng\.)\s*/i, "").split(" ")[0]}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-wesal-border bg-white text-wesal-charcoal-muted hover:border-red-300 hover:text-red-600"
                  title={t.nav.logout}
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link href="/auth/login" className="wesal-btn-outline whitespace-nowrap py-2 px-3 text-xs">
                  {t.nav.login}
                </Link>
                <Link href="/submit-story" className="wesal-btn-primary whitespace-nowrap py-2 px-3 text-xs">
                  <PenSquare className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.nav.submitStory}</span>
                </Link>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="xl:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-wesal-border bg-white text-wesal-charcoal"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-wesal-border bg-wesal-ivory-card px-4 py-4 shadow-editorial-lg">
          <nav className="flex flex-col gap-1">
            {navLinks.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${
                    active
                      ? "bg-wesal-petrol/10 text-wesal-petrol"
                      : "text-wesal-charcoal hover:bg-wesal-ivory-warm"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-wesal-charcoal hover:bg-wesal-ivory-warm"
            >
              {t.nav.contact}
            </Link>
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-wesal-border pt-4">
            {user ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="wesal-btn-primary w-full"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>{t.nav.dashboard} ({user.fullName})</span>
                </Link>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/messages"
                    onClick={() => setMobileOpen(false)}
                    className="wesal-btn-outline w-full text-xs"
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span>{t.nav.messages} ({unreadMessages})</span>
                  </Link>
                  <button
                    type="button"
                    onClick={logout}
                    className="wesal-btn-outline w-full text-xs border-red-200 text-red-700"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{t.nav.logout}</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/auth/login"
                  onClick={() => setMobileOpen(false)}
                  className="wesal-btn-outline w-full text-xs"
                >
                  {t.nav.login}
                </Link>
                <Link
                  href="/submit-story"
                  onClick={() => setMobileOpen(false)}
                  className="wesal-btn-primary w-full text-xs"
                >
                  {t.nav.submitStory}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
