import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { createNotification, recordAuditLog, sanitizePlainText } from "@/lib/security";

const actionSchema = z.object({
  status: z.enum(["ACCEPTED", "DECLINED", "CANCELLED"]),
  responseNote: z.string().max(1000).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const cr = await prisma.contactRequest.findUnique({
    where: { id },
    include: { story: true },
  });

  if (!cr) {
    return NextResponse.json({ error: "Contact request not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const { status, responseNote } = parsed.data;

  // Authorization check
  if (status === "CANCELLED") {
    if (cr.journalistId !== auth.user.id && auth.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  } else {
    if (cr.citizenId !== auth.user.id && auth.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Only the story owner can accept or decline" }, { status: 403 });
    }
  }

  const updated = await prisma.contactRequest.update({
    where: { id },
    data: {
      status,
      responseNote: responseNote ? sanitizePlainText(responseNote, 1000) : null,
      respondedAt: new Date(),
    },
  });

  let conversation = null;

  if (status === "ACCEPTED") {
    // Open secure conversation & assign story if unassigned
    conversation = await prisma.conversation.upsert({
      where: {
        storyId_citizenId_journalistId: {
          storyId: cr.storyId,
          citizenId: cr.citizenId,
          journalistId: cr.journalistId,
        },
      },
      create: {
        storyId: cr.storyId,
        citizenId: cr.citizenId,
        journalistId: cr.journalistId,
        status: "ACTIVE",
      },
      update: { status: "ACTIVE" },
    });

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: cr.journalistId,
        content: cr.message,
        messageType: "TEXT",
      },
    });

    if (responseNote?.trim()) {
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          senderId: cr.citizenId,
          content: sanitizePlainText(responseNote, 1000),
          messageType: "TEXT",
        },
      });
    }

    if (!cr.story.assignedJournalistId) {
      await prisma.storySubmission.update({
        where: { id: cr.storyId },
        data: {
          assignedJournalistId: cr.journalistId,
          status: "ASSIGNED",
        },
      });
    }

    await createNotification({
      userId: cr.journalistId,
      type: "CONTACT_REQUEST",
      titleAr: "تم قبول طلب التواصل! يمكنك بدء المحادثة الآن",
      titleEn: "Contact Request Accepted — Conversation Opened",
      bodyAr: `وافق صاحب القصة (${cr.story.trackingCode}) على تواصلك، وتم فتح محادثة آمنة في مركز التواصل.`,
      bodyEn: `The story owner (${cr.story.trackingCode}) accepted your contact request.`,
      linkUrl: "/messages",
    });
  } else if (status === "DECLINED") {
    await createNotification({
      userId: cr.journalistId,
      type: "CONTACT_REQUEST",
      titleAr: "تحديث حول طلب التواصل",
      titleEn: "Contact Request Update",
      bodyAr: `اعتذر صاحب القصة (${cr.story.trackingCode}) عن طلب التواصل في الوقت الحالي.`,
      bodyEn: `The story owner (${cr.story.trackingCode}) declined the contact request.`,
      linkUrl: "/dashboard/journalist",
    });
  }

  await recordAuditLog({
    actorId: auth.user.id,
    action: `CONTACT_REQUEST_${status}`,
    entityType: "CONTACT_REQUEST",
    entityId: id,
    req,
  });

  return NextResponse.json({ contactRequest: updated, conversation });
}
