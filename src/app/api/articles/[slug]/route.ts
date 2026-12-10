import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  const article = await prisma.publishedArticle.findUnique({
    where: { slug },
    include: {
      category: true,
      area: true,
      story: {
        select: {
          trackingCode: true,
          submittedAt: true,
          requestConfidentiality: true,
        },
      },
      journalist: {
        select: {
          id: true,
          fullName: true,
          avatarUrl: true,
          journalistProfile: {
            select: {
              id: true,
              mediaOrganization: true,
              professionalTitle: true,
              bio: true,
              verificationStatus: true,
              verifiedAt: true,
            },
          },
        },
      },
      updates: {
        orderBy: { createdAt: "desc" },
        include: {
          author: { select: { id: true, fullName: true } },
        },
      },
    },
  });

  if (!article || article.status !== "PUBLISHED") {
    return NextResponse.json({ error: "Published article not found" }, { status: 404 });
  }

  // Increment real views counter asynchronously
  await prisma.publishedArticle.update({
    where: { id: article.id },
    data: { viewsCount: { increment: 1 } },
  });

  // Related WESAL-published articles only (same category or Qena district)
  const related = await prisma.publishedArticle.findMany({
    where: {
      id: { not: article.id },
      status: "PUBLISHED",
      OR: [{ categoryId: article.categoryId }, { areaId: article.areaId }],
    },
    orderBy: { publishedAt: "desc" },
    take: 3,
    include: {
      category: { select: { nameAr: true, nameEn: true, slug: true } },
      area: { select: { nameAr: true, nameEn: true, slug: true } },
      journalist: { select: { fullName: true } },
    },
  });

  return NextResponse.json({
    article: { ...article, viewsCount: article.viewsCount + 1 },
    related,
  });
}
