import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth, requireVerifiedJournalist } from "@/lib/auth";
import { createNotification, recordAuditLog, sanitizePlainText } from "@/lib/security";

const createSchema = z.object({
  storyId: z.string().min(1),
  message: z.string().min(10).max(2000),
  proposedMeetingTime: z.string().optional().nullable(),
});

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const where =
    auth.user.role === "JOURNALIST"
      ? { journalistId: auth.user.id }
      : auth.user.role === "CITIZEN"
        ? { citizenId: auth.user.id }
        : {};

  const requests = await prisma.contactRequest.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      story: {
        select: {
          id: true,
          trackingCode: true,
          title: true,
          status: true,
          requestConfidentiality: true,
          category: { select: { nameAr: true, nameEn: true } },
          area: { select: { nameAr: true, nameEn: true } },
        },
      },
      journalist: {
        select: {
          id: true,
          fullName: true,
          journalistProfile: {
            select: {
              id: true,
              mediaOrganization: true,
              professionalTitle: true,
              verificationStatus: true,
            },
          },
        },
      },
      citizen: {
        select: { id: true, fullName: true },
      },
    },
  });

  // Protect confidential citizen names from journalists until accepted
  const safeRequests = requests.map((r) => ({
    ...r,
    citizen:
      auth.user.role === "JOURNALIST" && r.story.requestConfidentiality
        ? { id: r.citizen.id, fullName: "صاحب قصة (هوية سرية)" }
        : auth.user.role === "JOURNALIST" && r.status !== "ACCEPTED"
          ? { id: r.citizen.id, fullName: "مواطن من محافظة قنا (الاسم يظهر بعد القبول)" }
          : r.citizen,
  }));

  return NextResponse.json({ requests: safeRequests });
}

export async function POST(req: NextRequest) {
  const auth = await requireVerifiedJournalist();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please write a message of at least 10 characters", errorAr: "يرجى كتابة رسالة تعريفية لا تقل عن 10 أحرف." },
        { status: 400 }
      );
    }

    const { storyId, message, proposedMeetingTime } = parsed.data;
    const story = await prisma.storySubmission.findUnique({ where: { id: storyId } });

    if (!story || story.status !== "APPROVED_FOR_DISCOVERY") {
      return NextResponse.json(
        { error: "Story is not open for new contact requests", errorAr: "هذه القصة غير متاحة حالياً لطلبات تواصل جديدة." },
        { status: 404 }
      );
    }

    if (!story.allowJournalistContact) {
      return NextResponse.json(
        { error: "Citizen disabled direct journalist contact", errorAr: "صاحب القصة لم يفعّل خيار التواصل المباشر حالياً." },
        { status: 403 }
      );
    }

    const existingPending = await prisma.contactRequest.findFirst({
      where: {
        storyId,
        journalistId: auth.user.id,
        status: { in: ["PENDING", "ACCEPTED"] },
      },
    });
    if (existingPending) {
      return NextResponse.json(
        { error: "You already sent a contact request for this story", errorAr: "لقد أرسلت طلب تواصل بالفعل لهذه القصة." },
        { status: 409 }
      );
    }

    const contactRequest = await prisma.contactRequest.create({
      data: {
        storyId: story.id,
        journalistId: auth.user.id,
        citizenId: story.citizenId,
        message: sanitizePlainText(message, 2000),
        proposedMeetingTime: proposedMeetingTime ? new Date(proposedMeetingTime) : null,
        status: "PENDING",
      },
    });

    await createNotification({
      userId: story.citizenId,
      type: "CONTACT_REQUEST",
      titleAr: "طلب تواصل جديد من صحفي موثق",
      titleEn: "New Contact Request from a Verified Journalist",
      bodyAr: `أرسل الصحفي الموثق ${auth.user.fullName} طلب تواصل لمتابعة قصتك (${story.trackingCode}).`,
      bodyEn: `Verified journalist ${auth.user.fullName} requested to contact you about story ${story.trackingCode}.`,
      linkUrl: "/messages",
    });

    await recordAuditLog({
      actorId: auth.user.id,
      action: "CONTACT_REQUEST_SENT",
      entityType: "CONTACT_REQUEST",
      entityId: contactRequest.id,
      req,
      details: { storyId: story.id },
    });

    return NextResponse.json({ contactRequest }, { status: 201 });
  } catch (err) {
    console.error("POST /api/contact-requests error:", err);
    return NextResponse.json({ error: "Failed to send contact request" }, { status: 500 });
  }
}
