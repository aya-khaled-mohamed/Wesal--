import React from "react";
import { prisma } from "@/lib/db";
import { buildSafePublicSummary } from "@/lib/security";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [
    categories,
    centers,
    publishedArticles,
    waitingStoriesRaw,
    verifiedJournalists,
    submittedStories,
    publishedInvestigations,
    publishedByArea,
    waitingByArea,
  ] = await Promise.all([
    prisma.storyCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.geographicArea.findMany({
      where: { type: "CENTER", isActive: true },
      orderBy: { nameAr: "asc" },
      include: {
        children: {
          where: { isActive: true },
          select: { id: true, slug: true, nameAr: true, nameEn: true },
        },
      },
    }),
    // CRITICAL RULE: ONLY articles actually investigated & published through verified WESAL journalists!
    prisma.publishedArticle.findMany({
      where: {
        status: "PUBLISHED",
        journalist: {
          status: "ACTIVE",
          journalistProfile: { verificationStatus: "VERIFIED" },
        },
      },
      orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
      take: 4,
      include: {
        category: { select: { slug: true, nameAr: true, nameEn: true, colorHex: true } },
        area: { select: { slug: true, nameAr: true, nameEn: true } },
        journalist: {
          select: {
            fullName: true,
            journalistProfile: { select: { id: true, mediaOrganization: true } },
          },
        },
      },
    }),
    prisma.storySubmission.findMany({
      where: { status: "APPROVED_FOR_DISCOVERY" },
      orderBy: [{ approvedAt: "desc" }, { createdAt: "desc" }],
      take: 4,
      select: {
        id: true,
        trackingCode: true,
        title: true,
        publicSummary: true,
        detailedDescription: true,
        priority: true,
        requestConfidentiality: true,
        submittedAt: true,
        createdAt: true,
        category: { select: { slug: true, nameAr: true, nameEn: true, iconName: true } },
        area: { select: { slug: true, nameAr: true, nameEn: true } },
      },
    }),
    prisma.journalistProfile.count({
      where: { verificationStatus: "VERIFIED", user: { status: "ACTIVE" } },
    }),
    prisma.storySubmission.count({
      where: { status: { notIn: ["DRAFT", "WITHDRAWN"] } },
    }),
    prisma.publishedArticle.count({
      where: { status: "PUBLISHED" },
    }),
    prisma.publishedArticle.groupBy({
      by: ["areaId"],
      where: { status: "PUBLISHED" },
      _count: { _all: true },
    }),
    prisma.storySubmission.groupBy({
      by: ["areaId"],
      where: { status: { in: ["APPROVED_FOR_DISCOVERY", "ASSIGNED", "IN_INVESTIGATION"] } },
      _count: { _all: true },
    }),
  ]);

  const pubMap = new Map(publishedByArea.map((x) => [x.areaId, x._count._all]));
  const waitMap = new Map(waitingByArea.map((x) => [x.areaId, x._count._all]));

  const areas = centers.map((c) => ({
    id: c.id,
    slug: c.slug,
    nameAr: c.nameAr,
    nameEn: c.nameEn,
    mapX: c.mapX,
    mapY: c.mapY,
    villages: c.children,
    publishedCount: pubMap.get(c.id) ?? 0,
    waitingCount: waitMap.get(c.id) ?? 0,
    totalPublicInterest: (pubMap.get(c.id) ?? 0) + (waitMap.get(c.id) ?? 0),
  }));

  const waitingStories = waitingStoriesRaw.map((s) => ({
    id: s.id,
    trackingCode: s.trackingCode,
    title: s.title,
    summary: buildSafePublicSummary(s.publicSummary, s.detailedDescription),
    priority: s.priority,
    isConfidential: s.requestConfidentiality,
    submittedAt: (s.submittedAt ?? s.createdAt).toISOString(),
    category: s.category,
    area: s.area,
  }));

  const articles = publishedArticles.map((a) => ({
    id: a.id,
    slug: a.slug,
    title: a.title,
    summary: a.summary,
    featuredImageUrl: a.featuredImageUrl,
    publishedAt: (a.publishedAt ?? a.createdAt).toISOString(),
    category: a.category,
    area: a.area,
    journalistName: a.journalist.fullName,
    journalistOrg: a.journalist.journalistProfile?.mediaOrganization ?? "",
  }));

  return (
    <HomeClient
      categories={categories}
      areas={areas}
      articles={articles}
      waitingStories={waitingStories}
      stats={{
        verifiedJournalists,
        submittedStories,
        publishedInvestigations,
        coveredAreas: centers.length,
      }}
    />
  );
}
