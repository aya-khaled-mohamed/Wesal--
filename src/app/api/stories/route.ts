import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, getCurrentUser, requireAuth, requireVerifiedJournalist } from "@/lib/auth";
import {
  buildSafePublicSummary,
  checkRateLimit,
  createNotification,
  generateRandomToken,
  generateTrackingCode,
  getClientIp,
  hashPassword,
  recordAuditLog,
  sanitizePlainText,
} from "@/lib/security";

const createStorySchema = z.object({
  title: z.string().min(5).max(200),
  categoryId: z.string().min(1),
  areaId: z.string().min(1),
  village: z.string().max(120).optional().nullable(),
  relatedLocation: z.string().max(240).optional().nullable(),
  detailedDescription: z.string().min(20).max(12000),
  allowJournalistContact: z.boolean().default(true),
  requestConfidentiality: z.boolean().default(false),
  agreedPrivacy: z.boolean().default(true),
  confirmedAccuracy: z.boolean().default(true),
  isDraft: z.boolean().default(false),
  attachmentIds: z.array(z.string()).optional(),
  // Optional inline citizen registration if guest submits from Step 1
  citizenRegistration: z
    .object({
      fullName: z.string().min(3).max(120),
      email: z.string().email().max(160),
      phone: z.string().min(8).max(25).optional().or(z.literal("")),
      password: z.string().min(8).max(120),
    })
    .optional(),
});

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const scope = searchParams.get("scope") || "waiting"; // waiting | mine | journalist
  const category = searchParams.get("category") || undefined;
  const area = searchParams.get("area") || undefined;
  const q = searchParams.get("q")?.trim() || undefined;
  const statusFilter = searchParams.get("status") || undefined;
  const priority = searchParams.get("priority") || undefined;
  const sort = searchParams.get("sort") || "newest"; // newest | priority | relevance

  try {
    // 1. PUBLIC / WAITING STORIES (STRICTLY ANONYMIZED!)
    if (scope === "waiting") {
      const user = await getCurrentUser();
      const isVerifiedJournalist =
        user?.role === "JOURNALIST" && user.journalistProfile?.verificationStatus === "VERIFIED";

      const where: Record<string, unknown> = {
        status: "APPROVED_FOR_DISCOVERY",
      };
      if (category) where.category = { slug: category };
      if (area) where.area = { slug: area };
      if (priority) where.priority = priority;
      if (q) {
        where.OR = [
          { title: { contains: q } },
          { publicSummary: { contains: q } },
          { village: { contains: q } },
        ];
      }

      const stories = await prisma.storySubmission.findMany({
        where,
        orderBy:
          sort === "priority"
            ? [{ priority: "desc" }, { approvedAt: "desc" }]
            : [{ approvedAt: "desc" }, { createdAt: "desc" }],
        take: 60,
        select: {
          id: true,
          trackingCode: true,
          title: true,
          publicSummary: true,
          detailedDescription: true,
          priority: true,
          status: true,
          allowJournalistContact: true,
          requestConfidentiality: true,
          submittedAt: true,
          approvedAt: true,
          createdAt: true,
          category: { select: { id: true, slug: true, nameAr: true, nameEn: true, colorHex: true, iconName: true } },
          area: { select: { id: true, slug: true, nameAr: true, nameEn: true } },
          _count: { select: { attachments: true, contactRequests: true } },
          savedBy: isVerifiedJournalist
            ? { where: { journalistId: user!.id }, select: { id: true } }
            : false,
          matches:
            isVerifiedJournalist && user?.journalistProfile
              ? {
                  where: { journalistProfileId: user.journalistProfile.id },
                  select: { score: true, reasonsJson: true, status: true },
                }
              : false,
        },
      });

      // NEVER return citizenId, citizen email/phone, exact relatedLocation, or full raw description publicly!
      const safeStories = stories.map((s) => {
        const match = Array.isArray(s.matches) && s.matches[0] ? s.matches[0] : null;
        return {
          id: s.id,
          trackingCode: s.trackingCode,
          title: s.title,
          summary: buildSafePublicSummary(s.publicSummary, s.detailedDescription),
          priority: s.priority,
          status: s.status,
          allowJournalistContact: s.allowJournalistContact,
          isConfidential: s.requestConfidentiality,
          submittedAt: s.submittedAt ?? s.createdAt,
          category: s.category,
          area: s.area,
          attachmentsCount: s._count.attachments,
          contactRequestsCount: s._count.contactRequests,
          isSaved: Array.isArray(s.savedBy) && s.savedBy.length > 0,
          matchScore: match?.score ?? null,
          matchReasons: match?.reasonsJson ? JSON.parse(match.reasonsJson) : [],
        };
      });

      if (sort === "relevance") {
        safeStories.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
      }

      return NextResponse.json({ stories: safeStories });
    }

    // 2. CITIZEN'S OWN STORIES
    if (scope === "mine") {
      const auth = await requireAuth();
      if (auth.error) return auth.error;

      const stories = await prisma.storySubmission.findMany({
        where: {
          citizenId: auth.user.id,
          ...(statusFilter ? { status: statusFilter } : {}),
        },
        orderBy: { updatedAt: "desc" },
        include: {
          category: true,
          area: true,
          assignedJournalist: {
            select: {
              id: true,
              fullName: true,
              journalistProfile: {
                select: {
                  mediaOrganization: true,
                  professionalTitle: true,
                  verificationStatus: true,
                },
              },
            },
          },
          attachments: {
            select: { id: true, originalName: true, mimeType: true, fileSize: true, createdAt: true },
          },
          contactRequests: {
            include: {
              journalist: {
                select: {
                  id: true,
                  fullName: true,
                  journalistProfile: {
                    select: { mediaOrganization: true, professionalTitle: true, verificationStatus: true },
                  },
                },
              },
            },
            orderBy: { createdAt: "desc" },
          },
          publishedArticle: {
            select: { id: true, slug: true, title: true, publishedAt: true },
          },
        },
      });

      return NextResponse.json({ stories });
    }

    // 3. VERIFIED JOURNALIST DASHBOARD PAYLOAD
    if (scope === "journalist") {
      const auth = await requireVerifiedJournalist();
      if (auth.error) return auth.error;

      const jpId = auth.user.journalistProfile!.id;

      const [matches, activeInvestigations, savedStories, publishedArticles, contactRequests, unreadMessages, profileFull] =
        await Promise.all([
          prisma.storyMatch.findMany({
            where: {
              journalistProfileId: jpId,
              story: {
                status: "APPROVED_FOR_DISCOVERY",
                ...(category ? { category: { slug: category } } : {}),
                ...(area ? { area: { slug: area } } : {}),
              },
            },
            orderBy: { score: "desc" },
            include: {
              story: {
                select: {
                  id: true,
                  trackingCode: true,
                  title: true,
                  publicSummary: true,
                  detailedDescription: true,
                  priority: true,
                  status: true,
                  allowJournalistContact: true,
                  requestConfidentiality: true,
                  submittedAt: true,
                  category: true,
                  area: true,
                },
              },
            },
          }),
          prisma.storySubmission.findMany({
            where: {
              assignedJournalistId: auth.user.id,
              status: { in: ["ASSIGNED", "IN_INVESTIGATION"] },
            },
            orderBy: { updatedAt: "desc" },
            include: {
              category: true,
              area: true,
              citizen: {
                select: { id: true, fullName: true },
              },
              attachments: {
                select: { id: true, originalName: true, mimeType: true, fileSize: true },
              },
              publishedArticle: {
                select: { id: true, slug: true, title: true, status: true },
              },
            },
          }),
          prisma.savedStory.findMany({
            where: { journalistId: auth.user.id },
            orderBy: { createdAt: "desc" },
            include: {
              story: {
                select: {
                  id: true,
                  trackingCode: true,
                  title: true,
                  publicSummary: true,
                  detailedDescription: true,
                  priority: true,
                  status: true,
                  submittedAt: true,
                  category: true,
                  area: true,
                },
              },
            },
          }),
          prisma.publishedArticle.findMany({
            where: { journalistId: auth.user.id },
            orderBy: { createdAt: "desc" },
            include: {
              category: true,
              area: true,
              _count: { select: { updates: true } },
            },
          }),
          prisma.contactRequest.findMany({
            where: { journalistId: auth.user.id },
            orderBy: { createdAt: "desc" },
            include: {
              story: {
                select: { id: true, trackingCode: true, title: true, status: true, area: true, category: true },
              },
            },
          }),
          prisma.message.count({
            where: {
              readAt: null,
              senderId: { not: auth.user.id },
              conversation: { journalistId: auth.user.id },
            },
          }),
          prisma.journalistProfile.findUnique({
            where: { id: jpId },
            include: {
              interests: { include: { category: true, area: true } },
              verificationDocuments: {
                select: { id: true, documentType: true, originalName: true, status: true, uploadedAt: true },
              },
            },
          }),
        ]);

      const formattedMatches = matches.map((m) => ({
        id: m.id,
        score: m.score,
        status: m.status,
        reasons: JSON.parse(m.reasonsJson || "[]"),
        story: {
          ...m.story,
          summary: buildSafePublicSummary(m.story.publicSummary, m.story.detailedDescription),
          detailedDescription: undefined,
        },
      }));

      // Protect confidential citizen names even in assigned investigations until accepted
      const safeActive = activeInvestigations.map((s) => ({
        ...s,
        citizenDisplayName: s.requestConfidentiality ? "صاحب قصة (هوية سرية)" : s.citizen.fullName,
        citizen: undefined,
      }));

      const formattedSaved = savedStories.map((sv) => ({
        id: sv.id,
        savedAt: sv.createdAt,
        story: {
          ...sv.story,
          summary: buildSafePublicSummary(sv.story.publicSummary, sv.story.detailedDescription),
          detailedDescription: undefined,
        },
      }));

      const stats = {
        receivedLeads: formattedMatches.length,
        acceptedStories: contactRequests.filter((c) => c.status === "ACCEPTED").length,
        activeInvestigations: safeActive.length,
        publishedArticles: publishedArticles.filter((a) => a.status === "PUBLISHED").length,
        unreadMessages,
      };

      return NextResponse.json({
        stats,
        recommendedMatches: formattedMatches,
        activeInvestigations: safeActive,
        savedStories: formattedSaved,
        publishedArticles,
        contactRequests,
        profile: profileFull,
      });
    }

    return NextResponse.json({ error: "Invalid scope" }, { status: 400 });
  } catch (err) {
    console.error("GET /api/stories error:", err);
    return NextResponse.json({ error: "Failed to load stories" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`story-create:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait.", errorAr: "تم تجاوز الحد المؤقت لإرسال القصص." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = createStorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check all required story fields",
          errorAr: "يرجى التأكد من استيفاء جميع الحقول المطلوبة للقصة (العنوان 5 أحرف والتفاصيل 20 حرفاً على الأقل).",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (!d.isDraft && (!d.agreedPrivacy || !d.confirmedAccuracy)) {
      return NextResponse.json(
        {
          error: "Privacy agreement and accuracy confirmation are required",
          errorAr: "يجب الموافقة على سياسة الخصوصية وتأكيد صحة المعلومات قبل الإرسال النهائي.",
        },
        { status: 400 }
      );
    }

    let user = await getCurrentUser();

    // Seamless citizen registration from Step 1 of Story Submission!
    if (!user) {
      if (!d.citizenRegistration) {
        return NextResponse.json(
          { error: "Please sign in or complete Step 1 registration", errorAr: "يرجى تسجيل الدخول أو استكمال بيانات الخطوة الأولى." },
          { status: 401 }
        );
      }

      const reg = d.citizenRegistration;
      const email = reg.email.trim().toLowerCase();
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        return NextResponse.json(
          {
            error: "An account with this email already exists. Please sign in first.",
            errorAr: "هذا البريد الإلكتروني مسجل مسبقاً. يرجى تسجيل الدخول أولاً.",
          },
          { status: 409 }
        );
      }

      const passwordHash = await hashPassword(reg.password);
      const created = await prisma.user.create({
        data: {
          fullName: sanitizePlainText(reg.fullName, 120),
          email,
          phone: reg.phone?.trim() || null,
          passwordHash,
          role: "CITIZEN",
          status: "ACTIVE",
          emailVerifyToken: generateRandomToken(24),
        },
      });

      await prisma.citizenProfile.create({
        data: {
          userId: created.id,
          areaId: d.areaId,
          village: d.village ? sanitizePlainText(d.village, 120) : null,
          allowJournalistContactDefault: d.allowJournalistContact,
          confidentialityDefault: d.requestConfidentiality,
        },
      });

      const freePlan = await prisma.subscriptionPlan.findUnique({ where: { code: "CITIZEN_FREE" } });
      if (freePlan) {
        await prisma.userSubscription.create({
          data: { userId: created.id, planId: freePlan.id, status: "ACTIVE" },
        });
      }

      await createSession(created.id, req);
      user = await getCurrentUser();
    }

    if (!user) {
      return NextResponse.json({ error: "Authentication failed" }, { status: 401 });
    }

    // Check monthly citizen plan submission limits for non-draft submissions
    if (!d.isDraft && user.role === "CITIZEN") {
      const maxPerMonth = Number(
        (user.activeSubscription?.limits as { maxStoriesPerMonth?: number } | undefined)
          ?.maxStoriesPerMonth ?? 3
      );
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const monthlyCount = await prisma.storySubmission.count({
        where: {
          citizenId: user.id,
          status: { notIn: ["DRAFT", "WITHDRAWN"] },
          createdAt: { gte: startOfMonth },
        },
      });

      if (monthlyCount >= maxPerMonth) {
        return NextResponse.json(
          {
            error: `Monthly story limit (${maxPerMonth}) reached for your current plan.`,
            errorAr: `لقد وصلت إلى الحد الشهري لباقتك الحالية (${maxPerMonth} قصص). يمكنك حفظ القصة كمسودة أو ترقية الباقة.`,
          },
          { status: 403 }
        );
      }
    }

    // Verify category and Qena district exist
    const [cat, areaObj] = await Promise.all([
      prisma.storyCategory.findUnique({ where: { id: d.categoryId } }),
      prisma.geographicArea.findUnique({ where: { id: d.areaId } }),
    ]);

    if (!cat || !areaObj) {
      return NextResponse.json(
        { error: "Invalid category or Qena district", errorAr: "يرجى اختيار تصنيف ومركز صحيحين داخل محافظة قنا." },
        { status: 400 }
      );
    }

    const trackingCode = generateTrackingCode();
    const cleanTitle = sanitizePlainText(d.title, 200);
    const cleanDesc = sanitizePlainText(d.detailedDescription, 12000);

    const story = await prisma.storySubmission.create({
      data: {
        trackingCode,
        citizenId: user.id,
        categoryId: d.categoryId,
        areaId: d.areaId,
        village: d.village ? sanitizePlainText(d.village, 120) : null,
        relatedLocation: d.relatedLocation ? sanitizePlainText(d.relatedLocation, 240) : null,
        title: cleanTitle,
        publicSummary: buildSafePublicSummary(null, cleanDesc),
        detailedDescription: cleanDesc,
        status: d.isDraft ? "DRAFT" : "SUBMITTED",
        priority: "NORMAL",
        allowJournalistContact: d.allowJournalistContact,
        requestConfidentiality: d.requestConfidentiality,
        agreedPrivacy: d.agreedPrivacy,
        confirmedAccuracy: d.confirmedAccuracy,
        submittedAt: d.isDraft ? null : new Date(),
      },
      include: { category: true, area: true },
    });

    // Attach previously uploaded attachments belonging to this user
    if (d.attachmentIds && d.attachmentIds.length > 0) {
      await prisma.attachment.updateMany({
        where: {
          id: { in: d.attachmentIds },
          uploaderId: user.id,
        },
        data: { storyId: story.id },
      });
    }

    if (!d.isDraft) {
      await createNotification({
        userId: user.id,
        type: "STORY_STATUS",
        titleAr: `تم استلام قصتك بنجاح (${trackingCode})`,
        titleEn: `Story Received Successfully (${trackingCode})`,
        bodyAr: "يقوم فريق المراجعة في وِصال الآن بفحص قصتك تمهيداً لترشيحها للصحفيين الموثقين.",
        bodyEn: "WESAL's editorial moderation team is reviewing your story before matching verified journalists.",
        linkUrl: "/dashboard/citizen",
      });
    }

    await recordAuditLog({
      actorId: user.id,
      action: d.isDraft ? "STORY_DRAFT_SAVED" : "STORY_SUBMITTED",
      entityType: "STORY",
      entityId: story.id,
      req,
      details: { trackingCode, area: areaObj.slug, category: cat.slug },
    });

    return NextResponse.json({ story }, { status: 201 });
  } catch (err) {
    console.error("POST /api/stories error:", err);
    return NextResponse.json(
      { error: "Failed to save story", errorAr: "حدث خطأ أثناء حفظ القصة." },
      { status: 500 }
    );
  }
}
