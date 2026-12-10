import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";

const patchSchema = z.object({
  action: z.enum(["BLOCK", "UNBLOCK", "ARCHIVE"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const conv = await prisma.conversation.findUnique({ where: { id } });
  if (!conv) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }

  const isParticipant =
    conv.citizenId === auth.user.id ||
    conv.journalistId === auth.user.id ||
    auth.user.role === "ADMIN";
  if (!isParticipant) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const { action } = parsed.data;
  if (action === "UNBLOCK" && conv.blockedById && conv.blockedById !== auth.user.id && auth.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only the user who blocked can unblock" }, { status: 403 });
  }

  const updated = await prisma.conversation.update({
    where: { id },
    data:
      action === "BLOCK"
        ? { status: "BLOCKED", blockedById: auth.user.id }
        : action === "UNBLOCK"
          ? { status: "ACTIVE", blockedById: null }
          : { status: "ARCHIVED" },
  });

  await recordAuditLog({
    actorId: auth.user.id,
    action: `CONVERSATION_${action}`,
    entityType: "CONVERSATION",
    entityId: id,
    req,
  });

  return NextResponse.json({ conversation: updated });
}
