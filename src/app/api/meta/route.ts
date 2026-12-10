import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const [
      categories,
      centers,
      verifiedJournalists,
      submittedStories,
      publishedInvestigations,
      waitingStoriesCount,
      publishedByArea,
      waitingByArea,
    ] = await Promise.all([
      prisma.storyCategory.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        include: {
          _count: {
            select: {
              publishedArticles: { where: { status: "PUBLISHED" } },
              stories: { where: { status: "APPROVED_FOR_DISCOVERY" } },
            },
          },
        },
      }),
      prisma.geographicArea.findMany({
        where: { type: "CENTER", isActive: true },
        orderBy: { nameAr: "asc" },
        include: {
          children: {
            where: { isActive: true },
            orderBy: { nameAr: "asc" },
            select: { id: true, slug: true, nameAr: true, nameEn: true, type: true },
          },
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
      prisma.storySubmission.count({
        where: { status: "APPROVED_FOR_DISCOVERY" },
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

    const areasWithCounts = centers.map((c) => ({
      id: c.id,
      slug: c.slug,
      nameAr: c.nameAr,
      nameEn: c.nameEn,
      lat: c.lat,
      lng: c.lng,
      mapX: c.mapX,
      mapY: c.mapY,
      villages: c.children,
      publishedCount: pubMap.get(c.id) ?? 0,
      waitingCount: waitMap.get(c.id) ?? 0,
      totalPublicInterest: (pubMap.get(c.id) ?? 0) + (waitMap.get(c.id) ?? 0),
    }));

    return NextResponse.json({
      categories,
      areas: areasWithCounts,
      stats: {
        verifiedJournalists,
        submittedStories,
        publishedInvestigations,
        waitingStoriesCount,
        coveredAreas: centers.length,
      },
    });
  } catch (err) {
    console.error("GET /api/meta error:", err);
    return NextResponse.json({ error: "Failed to load platform metadata" }, { status: 500 });
  }
}
