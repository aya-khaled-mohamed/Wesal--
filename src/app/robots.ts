import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/stories", "/waiting-stories", "/journalists", "/how-it-works", "/about", "/contact", "/subscriptions"],
        disallow: ["/api/", "/dashboard/", "/messages"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
