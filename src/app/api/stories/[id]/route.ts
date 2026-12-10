import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, requireAuth } from "@/lib/auth";
import { buildSafePublicSummary, createNotification, recordAuditLog, sanitizePlainText } from "@/lib/security";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();

  const story = await prisma.storySubmission.findUnique({
    where: { id },
    include: {
      category: true,
      area: true,
      citizen: { select: { id: true, fullName: true, email: true, phone: true } },
      assignedJournalist: {
        select: {
          id: true,
          fullName: true,
          journalistProfile: {
            select: { mediaOrganization: true, professionalTitle: true, verificationStatus: true },
          },
        },
      },
      attachments: {
        select: { id: true, originalName: true, mimeType: true, fileSize: true, isPrivate: true, createdAt: true },
      },
      contactRequests: user
        ? {
            where:
              user.role === "JOURNALIST"
                ? { journalistId: user.id }
                : user.role === "CITIZEN"
                  ? { citizenId: user.id }
                  : undefined,
            orderBy: { createdAt: "desc" },
          }
        : false,
      publishedArticle: { select: { id: true, slug: true, title: true, status: true } },
    },
  });

  if (!story) {
    return NextResponse.json({ error: "Story not found", errorAr: "القصة غير موجودة." }, { status: 404 });
  }

  const isOwner = user?.id === story.citizenId;
  const isStaff = user?.role === "ADMIN" || user?.role === "MODERATOR";
  const isVerifiedJournalist =
    user?.role === "JOURNALIST" && user.journalistProfile?.verificationStatus === "VERIFIED";
  const isAssignedJournalist = isVerifiedJournalist && story.assignedJournalistId === user?.id;

  // Non-discoverable stories are strictly restricted to owner, staff, or assigned journalist
  if (story.status !== "APPROVED_FOR_DISCOVERY" && !isOwner && !isStaff && !isAssignedJournalist) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // Check if journalist has an ACCEPTED contact request
  const hasAcceptedContact =
    isVerifiedJournalist &&
    Array.isArray(story.contactRequests) &&
    story.contactRequests.some((cr) => cr.status === "ACCEPTED");

  // Privacy guard: NEVER expose citizen contact info or confidential details publicly
  const canSeeFullNarrative = isOwner || isStaff || isAssignedJournalist || hasAcceptedContact;
  const canSeeCitizenContact =
    isOwner || isStaff || (hasAcceptedContact && !story.requestConfidentiality);

  let isSaved = false;
  let matchInfo: { score: number; reasons: unknown[] } | null = null;
  if (isVerifiedJournalist && user?.journalistProfile) {
    const [savedRec, matchRec] = await Promise.all([
      prisma.savedStory.findUnique({
        where: { journalistId_storyId: { journalistId: user.id, storyId: story.id } },
      }),
      prisma.storyMatch.findUnique({
        where: {
          storyId_journalistProfileId: {
            storyId: story.id,
            journalistProfileId: user.journalistProfile.id,
          },
        },
      }),
    ]);
    isSaved = Boolean(savedRec);
    if (matchRec) {
      matchInfo = {
        score: matchRec.score,
        reasons: JSON.parse(matchRec.reasonsJson || "[]"),
      };
    }
  }

  return NextResponse.json({
    story: {
      id: story.id,
      trackingCode: story.trackingCode,
      title: story.title,
      summary: buildSafePublicSummary(story.publicSummary, story.detailedDescription),
      detailedDescription: canSeeFullNarrative ? story.detailedDescription : null,
      status: story.status,
      priority: story.priority,
      category: story.category,
      area: story.area,
      village: canSeeFullNarrative ? story.village : null,
      relatedLocation: canSeeFullNarrative ? story.relatedLocation : null,
      allowJournalistContact: story.allowJournalistContact,
      requestConfidentiality: story.requestConfidentiality,
      infoRequestMessage: isOwner || isStaff ? story.infoRequestMessage : null,
      moderatorNotes: isStaff ? story.moderatorNotes : null,
      submittedAt: story.submittedAt,
      approvedAt: story.approvedAt,
      createdAt: story.createdAt,
      assignedJournalist: story.assignedJournalist,
      publishedArticle: story.publishedArticle,
      attachments: canSeeFullNarrative ? story.attachments : [],
      attachmentsCount: story.attachments.length,
      citizen: canSeeCitizenContact
        ? { id: story.citizen.id, fullName: story.citizen.fullName, email: story.citizen.email, phone: story.citizen.phone }
        : {
            fullName: story.requestConfidentiality
              ? "هوية محمية بناءً على طلب صاحب القصة"
              : "مواطن من محافظة قنا (البيانات محمية حتى قبول التواصل)",
          },
      myContactRequest:
        isVerifiedJournalist && Array.isArray(story.contactRequests) && story.contactRequests[0]
          ? story.contactRequests[0]
          : null,
      isSaved,
      matchInfo,
    },
  });
}

const patchSchema = z.object({
  title: z.string().min(5).max(200).optional(),
  detailedDescription: z.string().min(20).max(12000).optional(),
  categoryId: z.string().optional(),
  areaId: z.string().optional(),
  village: z.string().max(120).optional().nullable(),
  relatedLocation: z.string().max(240).optional().nullable(),
  allowJournalistContact: z.boolean().optional(),
  requestConfidentiality: z.boolean().optional(),
  action: z
    .enum(["SAVE_DRAFT", "SUBMIT", "WITHDRAW", "START_INVESTIGATION"])
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const story = await prisma.storySubmission.findUnique({ where: { id } });
  if (!story) {
    return NextResponse.json({ error: "Story not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload", details: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;

  // Assigned Verified Journalist starting investigation
  if (d.action === "START_INVESTIGATION") {
    if (
      auth.user.role !== "JOURNALIST" ||
      auth.user.journalistProfile?.verificationStatus !== "VERIFIED" ||
      story.assignedJournalistId !== auth.user.id
    ) {
      return NextResponse.json({ error: "Only the assigned verified journalist can start investigation" }, { status: 403 });
    }

    const updated = await prisma.storySubmission.update({
      where: { id },
      data: { status: "IN_INVESTIGATION" },
    });

    await createNotification({
      userId: story.citizenId,
      type: "STORY_STATUS",
      titleAr: "بدء التحقيق الميداني في قصتك",
      titleEn: "Field Investigation Started on Your Story",
      bodyAr: `انتقلت قصتك (${story.trackingCode}) إلى مرحلة التحقيق الصحفي الميداني.`,
      bodyEn: `Your story (${story.trackingCode}) is now in active journalistic investigation.`,
      linkUrl: "/dashboard/citizen",
    });

    return NextResponse.json({ story: updated });
  }

  // Citizen updating their own story
  if (story.citizenId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (d.action === "WITHDRAW") {
    if (story.status === "PUBLISHED") {
      return NextResponse.json(
        { error: "Published stories cannot be withdrawn directly; please submit a report.", errorAr: "لا يمكن سحب قصة تم نشرها، يمكنك التواصل مع الإدارة." },
        { status: 400 }
      );
    }
    const updated = await prisma.storySubmission.update({
      where: { id },
      data: { status: "WITHDRAWN" },
    });
    await recordAuditLog({
      actorId: auth.user.id,
      action: "STORY_WITHDRAWN",
      entityType: "STORY",
      entityId: id,
      req,
    });
    return NextResponse.json({ story: updated });
  }

  const editableStatuses = ["DRAFT", "SUBMITTED", "NEEDS_INFO"];
  if (!editableStatuses.includes(story.status)) {
    return NextResponse.json(
      {
        error: "This story can no longer be edited directly",
        errorAr: "لا يمكن تعديل القصة بعد اعتمادها أو بدء التحقيق؛ يمكنك إرسال التحديثات للصحفي عبر الرسائل.",
      },
      { status: 400 }
    );
  }

  const updateData: Record<string, unknown> = {};
  if (d.title) updateData.title = sanitizePlainText(d.title, 200);
  if (d.detailedDescription) {
    const clean = sanitizePlainText(d.detailedDescription, 12000);
    updateData.detailedDescription = clean;
    updateData.publicSummary = buildSafePublicSummary(null, clean);
  }
  if (d.categoryId) updateData.categoryId = d.categoryId;
  if (d.areaId) updateData.areaId = d.areaId;
  if (d.village !== undefined) updateData.village = d.village ? sanitizePlainText(d.village, 120) : null;
  if (d.relatedLocation !== undefined)
    updateData.relatedLocation = d.relatedLocation ? sanitizePlainText(d.relatedLocation, 240) : null;
  if (d.allowJournalistContact !== undefined) updateData.allowJournalistContact = d.allowJournalistContact;
  if (d.requestConfidentiality !== undefined) updateData.requestConfidentiality = d.requestConfidentiality;

  if (d.action === "SUBMIT" || story.status === "NEEDS_INFO") {
    updateData.status = "SUBMITTED";
    updateData.submittedAt = story.submittedAt ?? new Date();
  }

  const updated = await prisma.storySubmission.update({
    where: { id },
    data: updateData,
    include: { category: true, area: true },
  });

  await recordAuditLog({
    actorId: auth.user.id,
    action: "STORY_UPDATED",
    entityType: "STORY",
    entityId: id,
    req,
  });

  return NextResponse.json({ story: updated });
}
