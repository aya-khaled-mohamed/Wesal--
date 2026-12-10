import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  const profile = await prisma.journalistProfile.findFirst({
    where: {
      OR: [{ id }, { userId: id }],
      verificationStatus: "VERIFIED",
      user: { status: "ACTIVE" },
    },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          avatarUrl: true,
          publishedArticles: {
            where: { status: "PUBLISHED" },
            orderBy: { publishedAt: "desc" },
            include: {
              category: true,
              area: true,
            },
          },
        },
      },
      interests: {
        include: {
          category: { select: { id: true, slug: true, nameAr: true, nameEn: true } },
          area: { select: { id: true, slug: true, nameAr: true, nameEn: true } },
        },
      },
    },
  });

  if (!profile) {
    return NextResponse.json({ error: "Verified journalist not found" }, { status: 404 });
  }

  let portfolioLinks: Array<{ title: string; url: string }> = [];
  try {
    portfolioLinks = JSON.parse(profile.portfolioLinksJson || "[]");
  } catch {
    portfolioLinks = [];
  }

  return NextResponse.json({
    journalist: {
      id: profile.id,
      userId: profile.user.id,
      fullName: profile.user.fullName,
      avatarUrl: profile.user.avatarUrl,
      mediaOrganization: profile.mediaOrganization,
      professionalTitle: profile.professionalTitle,
      credentialsSummary: profile.credentialsSummary,
      bio: profile.bio,
      yearsOfExperience: profile.yearsOfExperience,
      verificationStatus: profile.verificationStatus,
      verifiedAt: profile.verifiedAt,
      isAvailable: profile.isAvailable,
      publicEmail: profile.showPublicContact ? profile.publicEmail : null,
      portfolioLinks,
      specialties: profile.interests.filter((i) => i.category).map((i) => i.category!),
      coverageAreas: profile.interests.filter((i) => i.area).map((i) => i.area!),
      publishedArticles: profile.user.publishedArticles,
    },
  });
}
