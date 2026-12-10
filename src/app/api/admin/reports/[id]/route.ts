import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { recordAuditLog, sanitizePlainText } from "@/lib/security";

const schema = z.object({
  kind: z.enum(["REPORT", "INQUIRY"]).default("REPORT"),
  status: z.string().min(2).max(40),
  resolutionNotes: z.string().max(1500).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["ADMIN", "MODERATOR"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  if (parsed.data.kind === "INQUIRY") {
    const updated = await prisma.contactInquiry.update({
      where: { id },
      data: { status: parsed.data.status },
    });
    return NextResponse.json({ inquiry: updated });
  }

  const updated = await prisma.report.update({
    where: { id },
    data: {
      status: parsed.data.status,
      resolutionNotes: parsed.data.resolutionNotes
        ? sanitizePlainText(parsed.data.resolutionNotes, 1500)
        : undefined,
      resolvedById: auth.user.id,
    },
  });

  await recordAuditLog({
    actorId: auth.user.id,
    action: `REPORT_${parsed.data.status}`,
    entityType: "REPORT",
    entityId: id,
    req,
  });

  return NextResponse.json({ report: updated });
}
