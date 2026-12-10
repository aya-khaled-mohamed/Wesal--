import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireVerifiedJournalist } from "@/lib/auth";
import { createArticleSlug, createNotification, recordAuditLog, sanitizePlainText } from "@/lib/security";

const publishSchema = z.object({
  storyId: z.string().min(1),
  title: z.string().min(8).max(220),
  subtitle: z.string().max(300).optional().nullable(),
  summary: z.string().min(20).max(600),
  content: z.string().min(80).max(40000),
  featuredImageUrl: z.string().max(500).optional().nullable(),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
});

/**
 * GET /api/articles
 * CRITICAL WESAL RULE:
 * Returns ONLY articles investigated and published through verified WESAL journalists
 * linked 1-to-1 with real WESAL StorySubmissions. Never external or scraped news.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const q = searchParams.get("q")?.trim() || undefined;
  const category = searchParams.get("category") || undefined;
  const area = searchParams.get("area") || undefined;
  const featured = searchParams.get("featured") === "true";
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const pageSize = Math.min(24, Math.max(1, Number(searchParams.get("pageSize") || "12")));

  try {
    const where: Record<string, unknown> = {
      status: "PUBLISHED",
      journalist: {
        status: "ACTIVE",
        journalistProfile: { verificationStatus: "VERIFIED" },
      },
    };
    if (featured) where.isFeatured = true;
    if (category) where.category = { slug: category };
    if (area) where.area = { slug: area };
    if (q) {
      where.OR = [
        { title: { contains: q } },
        { summary: { contains: q } },
        { content: { contains: q } },
      ];
    }

    const [total, articles] = await Promise.all([
      prisma.publishedArticle.count({ where }),
      prisma.publishedArticle.findMany({
        where,
        orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          category: { select: { id: true, slug: true, nameAr: true, nameEn: true, colorHex: true } },
          area: { select: { id: true, slug: true, nameAr: true, nameEn: true } },
          journalist: {
            select: {
              id: true,
              fullName: true,
              avatarUrl: true,
              journalistProfile: {
                select: { id: true, mediaOrganization: true, professionalTitle: true, verificationStatus: true },
              },
            },
          },
          story: { select: { trackingCode: true } },
          _count: { select: { updates: true } },
        },
      }),
    ]);

    return NextResponse.json({
      articles,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    });
  } catch (err) {
    console.error("GET /api/articles error:", err);
    return NextResponse.json({ error: "Failed to load WESAL articles" }, { status: 500 });
  }
}

/**
 * POST /api/articles
 * Verified WESAL journalist publishes an investigated story from their assigned WESAL queue.
 */
export async function POST(req: NextRequest) {
  const auth = await requireVerifiedJournalist();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = publishSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please fill all required article fields",
          errorAr: "يرجى استيفاء العنوان والملخص ونص التحقيق (80 حرفاً على الأقل).",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const story = await prisma.storySubmission.findUnique({
      where: { id: d.storyId },
      include: { publishedArticle: true },
    });

    if (!story) {
      return NextResponse.json({ error: "Linked WESAL story not found" }, { status: 404 });
    }

    if (story.assignedJournalistId !== auth.user.id) {
      return NextResponse.json(
        {
          error: "You can only publish stories assigned to you through WESAL",
          errorAr: "لا يمكن نشر تحقيق إلا لقصة مسندة إليك ضمن منظومة وِصال.",
        },
        { status: 403 }
      );
    }

    if (story.publishedArticle) {
      return NextResponse.json(
        { error: "An article already exists for this story", errorAr: "تم إنشاء مقال بالفعل لهذه القصة." },
        { status: 409 }
      );
    }

    const slug = createArticleSlug(d.title);
    const isPublishing = d.status === "PUBLISHED";

    const article = await prisma.publishedArticle.create({
      data: {
        slug,
        storyId: story.id,
        journalistId: auth.user.id,
        categoryId: story.categoryId,
        areaId: story.areaId,
        title: sanitizePlainText(d.title, 220),
        subtitle: d.subtitle ? sanitizePlainText(d.subtitle, 300) : null,
        summary: sanitizePlainText(d.summary, 600),
        content: sanitizePlainText(d.content, 40000),
        featuredImageUrl: d.featuredImageUrl?.trim() || "/images/hero-dendera.jpg",
        status: d.status,
        publishedAt: isPublishing ? new Date() : null,
      },
      include: { category: true, area: true },
    });

    if (isPublishing) {
      await prisma.storySubmission.update({
        where: { id: story.id },
        data: { status: "PUBLISHED" },
      });

      await createNotification({
        userId: story.citizenId,
        type: "PUBLICATION",
        titleAr: "وصلت قصتك إلى النور! تم نشر التحقيق في وِصال",
        titleEn: "Your Story Has Been Published on WESAL!",
        bodyAr: `نشر الصحفي الموثق تحقيقاً حول قصتك (${story.trackingCode}): «${article.title}»`,
        bodyEn: `A verified journalist published an investigation based on your story (${story.trackingCode}).`,
        linkUrl: `/stories/${article.slug}`,
      });
    }

    await recordAuditLog({
      actorId: auth.user.id,
      action: isPublishing ? "ARTICLE_PUBLISHED" : "ARTICLE_DRAFT_CREATED",
      entityType: "ARTICLE",
      entityId: article.id,
      req,
      details: { storyId: story.id, slug: article.slug },
    });

    return NextResponse.json({ article }, { status: 201 });
  } catch (err) {
    console.error("POST /api/articles error:", err);
    return NextResponse.json({ error: "Failed to publish article" }, { status: 500 });
  }
}
