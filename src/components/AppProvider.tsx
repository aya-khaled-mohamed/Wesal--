"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getDictionary, type Locale } from "@/lib/i18n";
import type { TranslationDict } from "@/lib/i18n/ar";
import type { AuthenticatedUser } from "@/lib/auth";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";

interface ToastItem {
  id: string;
  type: "success" | "error" | "info";
  message: string;
}

interface AppContextValue {
  locale: Locale;
  dir: "rtl" | "ltr";
  t: TranslationDict;
  setLocale: (loc: Locale) => void;
  toggleLocale: () => void;
  user: AuthenticatedUser | null;
  authLoading: boolean;
  unreadNotifications: number;
  unreadMessages: number;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
  notify: (message: string, type?: "success" | "error" | "info") => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ar");
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const applyLocaleToDom = useCallback((loc: Locale) => {
    document.documentElement.lang = loc;
    document.documentElement.dir = loc === "ar" ? "rtl" : "ltr";
    try {
      localStorage.setItem("wesal_locale", loc);
      document.cookie = `wesal_locale=${loc}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("wesal_locale");
      if (saved === "en" || saved === "ar") {
        setLocaleState(saved);
        applyLocaleToDom(saved);
      } else {
        applyLocaleToDom("ar");
      }
    } catch {
      applyLocaleToDom("ar");
    }
  }, [applyLocaleToDom]);

  const setLocale = useCallback(
    (loc: Locale) => {
      setLocaleState(loc);
      applyLocaleToDom(loc);
    },
    [applyLocaleToDom]
  );

  const toggleLocale = useCallback(() => {
    setLocale(locale === "ar" ? "en" : "ar");
  }, [locale, setLocale]);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
        setUnreadNotifications(data.unreadNotifications ?? 0);
        setUnreadMessages(data.unreadMessages ?? 0);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setUnreadNotifications(0);
    setUnreadMessages(0);
    window.location.href = "/";
  }, []);

  const notify = useCallback(
    (message: string, type: "success" | "error" | "info" = "info") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    []
  );

  const dir = locale === "ar" ? "rtl" : "ltr";
  const t = getDictionary(locale);

  return (
    <AppContext.Provider
      value={{
        locale,
        dir,
        t,
        setLocale,
        toggleLocale,
        user,
        authLoading,
        unreadNotifications,
        unreadMessages,
        refreshAuth,
        logout,
        notify,
      }}
    >
      <div dir={dir} className="min-h-screen flex flex-col bg-wesal-ivory text-wesal-charcoal">
        {children}

        {/* Floating Toast Container */}
        <div
          className={`fixed bottom-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100%-2.5rem)] ${
            dir === "rtl" ? "left-5" : "right-5"
          }`}
          aria-live="polite"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-editorial-lg backdrop-blur-md transition-all ${
                toast.type === "success"
                  ? "border-wesal-palm/40 bg-emerald-50/95 text-emerald-950"
                  : toast.type === "error"
                    ? "border-red-300 bg-red-50/95 text-red-950"
                    : "border-wesal-petrol/30 bg-white/95 text-wesal-charcoal"
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-wesal-palm mt-0.5" />
              ) : toast.type === "error" ? (
                <AlertTriangle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
              ) : (
                <Info className="h-5 w-5 shrink-0 text-wesal-petrol mt-0.5" />
              )}
              <p className="flex-1 text-sm font-medium leading-relaxed">{toast.message}</p>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== toast.id))}
                className="rounded-md p-0.5 opacity-60 hover:opacity-100"
                aria-label="Close notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
