import { NextRequest, NextResponse } from "next/server";
import { destroySession, getCurrentUser } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  await destroySession();
  if (user) {
    await recordAuditLog({
      actorId: user.id,
      action: "USER_LOGOUT",
      entityType: "USER",
      entityId: user.id,
      req,
    });
  }
  return NextResponse.json({ ok: true });
}
