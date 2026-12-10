import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const conversations = await prisma.conversation.findMany({
    where:
      auth.user.role === "ADMIN"
        ? {}
        : {
            OR: [{ citizenId: auth.user.id }, { journalistId: auth.user.id }],
          },
    orderBy: { updatedAt: "desc" },
    include: {
      story: {
        select: {
          id: true,
          trackingCode: true,
          title: true,
          status: true,
          requestConfidentiality: true,
          area: { select: { nameAr: true, nameEn: true } },
        },
      },
      citizen: { select: { id: true, fullName: true } },
      journalist: {
        select: {
          id: true,
          fullName: true,
          journalistProfile: {
            select: { mediaOrganization: true, verificationStatus: true },
          },
        },
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      _count: {
        select: {
          messages: {
            where: { readAt: null, senderId: { not: auth.user.id } },
          },
        },
      },
    },
  });

  const safeConversations = conversations.map((c) => ({
    ...c,
    citizen:
      auth.user.id === c.journalistId && c.story.requestConfidentiality
        ? { id: c.citizen.id, fullName: "صاحب قصة (هوية سرية محمية)" }
        : c.citizen,
    lastMessage: c.messages[0] ?? null,
    unreadCount: c._count.messages,
  }));

  return NextResponse.json({ conversations: safeConversations });
}
