import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { computeMatchesForStory } from "@/lib/matching";
import { createNotification, recordAuditLog, sanitizePlainText } from "@/lib/security";

const schema = z.object({
  status: z
    .enum([
      "UNDER_REVIEW",
      "NEEDS_INFO",
      "APPROVED_FOR_DISCOVERY",
      "ASSIGNED",
      "IN_INVESTIGATION",
      "REJECTED",
    ])
    .optional(),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).optional(),
  categoryId: z.string().optional(),
  publicSummary: z.string().max(1000).optional(),
  moderatorNotes: z.string().max(1500).optional(),
  infoRequestMessage: z.string().max(1500).optional(),
  assignedJournalistId: z.string().nullable().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["ADMIN", "MODERATOR"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const story = await prisma.storySubmission.findUnique({ where: { id } });
  if (!story) {
    return NextResponse.json({ error: "Story not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid moderation payload", details: parsed.error.flatten() }, { status: 400 });
  }

  const d = parsed.data;
  const updateData: Record<string, unknown> = {};

  if (d.priority) updateData.priority = d.priority;
  if (d.categoryId) updateData.categoryId = d.categoryId;
  if (d.publicSummary !== undefined) updateData.publicSummary = sanitizePlainText(d.publicSummary, 1000);
  if (d.moderatorNotes !== undefined) updateData.moderatorNotes = sanitizePlainText(d.moderatorNotes, 1500);
  if (d.infoRequestMessage !== undefined)
    updateData.infoRequestMessage = sanitizePlainText(d.infoRequestMessage, 1500);

  if (d.assignedJournalistId !== undefined) {
    if (d.assignedJournalistId === null || d.assignedJournalistId === "") {
      updateData.assignedJournalistId = null;
      if (story.status === "ASSIGNED") {
        updateData.status = "APPROVED_FOR_DISCOVERY";
      }
    } else {
      // Ensure target journalist is verified!
      const jp = await prisma.journalistProfile.findFirst({
        where: { userId: d.assignedJournalistId, verificationStatus: "VERIFIED" },
      });
      if (!jp) {
        return NextResponse.json(
          { error: "Target journalist must be admin-verified", errorAr: "لا يمكن إسناد القصة إلا لصحفي موثق." },
          { status: 400 }
        );
      }
      updateData.assignedJournalistId = d.assignedJournalistId;
      updateData.status = d.status ?? "ASSIGNED";

      // Record admin override in StoryMatch
      await prisma.storyMatch.upsert({
        where: {
          storyId_journalistProfileId: { storyId: id, journalistProfileId: jp.id },
        },
        create: {
          storyId: id,
          journalistProfileId: jp.id,
          score: 100,
          reasonsJson: JSON.stringify([
            { code: "ADMIN_OVERRIDE", weight: 100, ar: "إسناد مباشر من فريق التحرير في وِصال", en: "Direct assignment by WESAL editorial team" },
          ]),
          status: "ASSIGNED",
          isOverriddenByAdmin: true,
        },
        update: {
          status: "ASSIGNED",
          isOverriddenByAdmin: true,
        },
      });

      // Open conversation automatically so verified journalist & citizen can coordinate safely
      await prisma.conversation.upsert({
        where: {
          storyId_citizenId_journalistId: {
            storyId: id,
            citizenId: story.citizenId,
            journalistId: d.assignedJournalistId,
          },
        },
        create: {
          storyId: id,
          citizenId: story.citizenId,
          journalistId: d.assignedJournalistId,
          status: "ACTIVE",
        },
        update: { status: "ACTIVE" },
      });

      await createNotification({
        userId: d.assignedJournalistId,
        type: "STORY_STATUS",
        titleAr: "تم إسناد قصة جديدة لك من إدارة وِصال",
        titleEn: "A Story Has Been Assigned to You by WESAL Editorial",
        bodyAr: `أسندت إليك إدارة التحرير القصة (${story.trackingCode}): ${story.title}`,
        bodyEn: `Editorial assigned story (${story.trackingCode}): ${story.title}`,
        linkUrl: "/dashboard/journalist",
      });
    }
  }

  if (d.status) {
    updateData.status = d.status;
    if (d.status === "APPROVED_FOR_DISCOVERY" && !story.approvedAt) {
      updateData.approvedAt = new Date();
    }
  }

  const updated = await prisma.storySubmission.update({
    where: { id },
    data: updateData,
    include: { category: true, area: true },
  });

  // Run Intelligent Story Matching Engine when approved for journalist discovery!
  let computedMatches: unknown[] = [];
  if (updated.status === "APPROVED_FOR_DISCOVERY") {
    computedMatches = await computeMatchesForStory(id, { notifyTopMatches: true });
    await createNotification({
      userId: story.citizenId,
      type: "STORY_STATUS",
      titleAr: "تم اعتماد قصتك وترشيحها للصحفيين الموثقين",
      titleEn: "Your Story Is Approved & Matched with Verified Journalists",
      bodyAr: `اجتازت قصتك (${story.trackingCode}) المراجعة وأصبحت متاحة للصحفيين الموثقين في قنا مع حماية خصوصيتك.`,
      bodyEn: `Your story (${story.trackingCode}) passed moderation and is now matched with verified Qena journalists.`,
      linkUrl: "/dashboard/citizen",
    });
  } else if (updated.status === "NEEDS_INFO") {
    await createNotification({
      userId: story.citizenId,
      type: "STORY_STATUS",
      titleAr: "فريق وِصال يطلب معلومات إضافية حول قصتك",
      titleEn: "WESAL Moderation Requested Additional Information",
      bodyAr: d.infoRequestMessage || "يرجى تحديث تفاصيل قصتك أو إرفاق مستندات داعمة من لوحة صاحب القصة.",
      bodyEn: d.infoRequestMessage || "Please add supporting details or documents from your dashboard.",
      linkUrl: "/dashboard/citizen",
    });
  } else if (updated.status === "REJECTED") {
    await createNotification({
      userId: story.citizenId,
      type: "STORY_STATUS",
      titleAr: "تحديث حالة قصتك في وِصال",
      titleEn: "Update on Your Story Submission",
      bodyAr: d.moderatorNotes || "نعتذر، لم تستوفِ القصة معايير النشر التحريري الحالية.",
      bodyEn: d.moderatorNotes || "Unfortunately this submission did not meet current editorial guidelines.",
      linkUrl: "/dashboard/citizen",
    });
  }

  await prisma.moderationAction.create({
    data: {
      moderatorId: auth.user.id,
      targetType: "STORY",
      targetId: id,
      action: `STORY_MODERATED_${updated.status}`,
      reason: d.moderatorNotes ?? d.infoRequestMessage ?? null,
    },
  });

  await recordAuditLog({
    actorId: auth.user.id,
    action: "STORY_MODERATED",
    entityType: "STORY",
    entityId: id,
    req,
    details: { status: updated.status, priority: updated.priority, matchesComputed: computedMatches.length },
  });

  return NextResponse.json({ story: updated, matchesCount: computedMatches.length });
}
