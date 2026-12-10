import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { checkRateLimit, createNotification, getClientIp, sanitizePlainText } from "@/lib/security";

const sendSchema = z.object({
  content: z.string().min(1).max(4000),
  messageType: z.enum(["TEXT", "APPOINTMENT", "FILE"]).default("TEXT"),
  appointmentAt: z.string().optional().nullable(),
  appointmentLocation: z.string().max(240).optional().nullable(),
  attachmentId: z.string().optional().nullable(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const conv = await prisma.conversation.findUnique({
    where: { id },
    include: {
      story: { select: { id: true, trackingCode: true, title: true, status: true, requestConfidentiality: true } },
    },
  });

  if (!conv) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }

  const isParticipant =
    conv.citizenId === auth.user.id ||
    conv.journalistId === auth.user.id ||
    auth.user.role === "ADMIN" ||
    auth.user.role === "MODERATOR";

  if (!isParticipant) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Mark incoming unread messages as read
  await prisma.message.updateMany({
    where: {
      conversationId: id,
      senderId: { not: auth.user.id },
      readAt: null,
    },
    data: { readAt: new Date() },
  });

  const messages = await prisma.message.findMany({
    where: { conversationId: id },
    orderBy: { createdAt: "asc" },
    include: {
      sender: { select: { id: true, fullName: true, role: true } },
      attachment: {
        select: { id: true, originalName: true, mimeType: true, fileSize: true },
      },
    },
  });

  const safeMessages = messages.map((m) => ({
    ...m,
    sender:
      auth.user.id === conv.journalistId &&
      conv.story.requestConfidentiality &&
      m.sender.id === conv.citizenId
        ? { ...m.sender, fullName: "صاحب قصة (هوية سرية)" }
        : m.sender,
  }));

  return NextResponse.json({ conversation: conv, messages: safeMessages });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const rl = checkRateLimit(`msg:${auth.user.id}:${getClientIp(req)}`, 40, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Message rate limit exceeded" }, { status: 429 });
  }

  const { id } = await context.params;
  const conv = await prisma.conversation.findUnique({ where: { id } });
  if (!conv) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }

  const isParticipant = conv.citizenId === auth.user.id || conv.journalistId === auth.user.id;
  if (!isParticipant) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (conv.status === "BLOCKED") {
    return NextResponse.json(
      { error: "Conversation is blocked", errorAr: "تم حظر هذه المحادثة ولا يمكن إرسال رسائل جديدة." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = sendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid message" }, { status: 400 });
  }

  const d = parsed.data;
  const message = await prisma.message.create({
    data: {
      conversationId: id,
      senderId: auth.user.id,
      content: sanitizePlainText(d.content, 4000),
      messageType: d.messageType,
      appointmentAt: d.appointmentAt ? new Date(d.appointmentAt) : null,
      appointmentLocation: d.appointmentLocation ? sanitizePlainText(d.appointmentLocation, 240) : null,
      attachmentId: d.attachmentId || null,
    },
    include: {
      sender: { select: { id: true, fullName: true, role: true } },
      attachment: { select: { id: true, originalName: true, mimeType: true, fileSize: true } },
    },
  });

  await prisma.conversation.update({
    where: { id },
    data: { updatedAt: new Date() },
  });

  const recipientId = conv.citizenId === auth.user.id ? conv.journalistId : conv.citizenId;
  await createNotification({
    userId: recipientId,
    type: "NEW_MESSAGE",
    titleAr: d.messageType === "APPOINTMENT" ? "مقترح موعد جديد في المحادثة" : "رسالة جديدة في مركز التواصل",
    titleEn: d.messageType === "APPOINTMENT" ? "New Appointment Proposal" : "New Message in WESAL Inbox",
    bodyAr: message.content.slice(0, 120),
    bodyEn: message.content.slice(0, 120),
    linkUrl: "/messages",
  });

  return NextResponse.json({ message }, { status: 201 });
}
