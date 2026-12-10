import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { recalculateAllDiscoverableMatches } from "@/lib/matching";
import { recordAuditLog } from "@/lib/security";

export async function POST(req: NextRequest) {
  const auth = await requireRole(["ADMIN", "MODERATOR"]);
  if (auth.error) return auth.error;

  const result = await recalculateAllDiscoverableMatches();
  await recordAuditLog({
    actorId: auth.user.id,
    action: "MATCHING_RECALCULATED",
    entityType: "SYSTEM",
    req,
    details: result,
  });

  return NextResponse.json(result);
}
