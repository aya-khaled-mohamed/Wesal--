import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic, Alexandria } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const ibmArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-ibm-arabic",
  display: "swap",
});

const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-alexandria",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "وِصال | WESAL — من الحكاية إلى الخبر | المنصة الصحفية المحلية لمحافظة قنا",
    template: "%s | وِصال — WESAL",
  },
  description:
    "منصة صحفية رقمية محلية تربط المواطنين وأصحاب القصص بالصحفيين الموثقين في محافظة قنا لتحويل الحكايات والقضايا إلى تحقيقات صحفية تصل إلى المجتمع.",
  openGraph: {
    type: "website",
    locale: "ar_EG",
    alternateLocale: "en_US",
    siteName: "WESAL | وِصال",
    title: "وِصال | WESAL — من الحكاية إلى الخبر",
    description:
      "المنصة الصحفية المحلية التشاركية الأولى في محافظة قنا، مصر. كل حكاية تستحق أن تصل.",
    images: [{ url: "/images/hero-dendera.jpg", width: 1200, height: 630, alt: "WESAL Qena" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={`${ibmArabic.variable} ${alexandria.variable}`}>
      <body className="font-sans antialiased bg-wesal-ivory text-wesal-charcoal">
        <AppProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}
