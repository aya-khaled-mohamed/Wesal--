import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const q = searchParams.get("q")?.trim() || undefined;
  const category = searchParams.get("category") || undefined;
  const area = searchParams.get("area") || undefined;

  try {
    const profiles = await prisma.journalistProfile.findMany({
      where: {
        verificationStatus: "VERIFIED",
        user: { status: "ACTIVE" },
        ...(q
          ? {
              OR: [
                { user: { fullName: { contains: q } } },
                { mediaOrganization: { contains: q } },
                { professionalTitle: { contains: q } },
                { bio: { contains: q } },
              ],
            }
          : {}),
        ...(category
          ? { interests: { some: { category: { slug: category } } } }
          : {}),
        ...(area
          ? { interests: { some: { area: { slug: area } } } }
          : {}),
      },
      orderBy: { verifiedAt: "desc" },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            _count: {
              select: {
                publishedArticles: { where: { status: "PUBLISHED" } },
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

    // Strictly respect privacy: never expose phone or private email without showPublicContact!
    const journalists = profiles.map((p) => ({
      id: p.id,
      userId: p.user.id,
      fullName: p.user.fullName,
      avatarUrl: p.user.avatarUrl,
      mediaOrganization: p.mediaOrganization,
      professionalTitle: p.professionalTitle,
      bio: p.bio,
      yearsOfExperience: p.yearsOfExperience,
      verificationStatus: p.verificationStatus,
      verifiedAt: p.verifiedAt,
      isAvailable: p.isAvailable,
      publicEmail: p.showPublicContact ? p.publicEmail : null,
      publishedCount: p.user._count.publishedArticles,
      specialties: p.interests.filter((i) => i.category).map((i) => i.category!),
      coverageAreas: p.interests.filter((i) => i.area).map((i) => i.area!),
    }));

    return NextResponse.json({ journalists });
  } catch (err) {
    console.error("GET /api/journalists error:", err);
    return NextResponse.json({ error: "Failed to load journalist directory" }, { status: 500 });
  }
}
