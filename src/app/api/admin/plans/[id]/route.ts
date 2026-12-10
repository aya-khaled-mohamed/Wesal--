import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { recordAuditLog, sanitizePlainText } from "@/lib/security";

const schema = z.object({
  nameAr: z.string().min(3).max(160).optional(),
  nameEn: z.string().min(3).max(160).optional(),
  priceEgp: z.coerce.number().min(0).max(50000).optional(),
  isActive: z.boolean().optional(),
  limitsJson: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid plan payload" }, { status: 400 });
  }

  if (parsed.data.limitsJson) {
    try {
      JSON.parse(parsed.data.limitsJson);
    } catch {
      return NextResponse.json({ error: "limitsJson must be valid JSON" }, { status: 400 });
    }
  }

  const updated = await prisma.subscriptionPlan.update({
    where: { id },
    data: {
      ...(parsed.data.nameAr ? { nameAr: sanitizePlainText(parsed.data.nameAr, 160) } : {}),
      ...(parsed.data.nameEn ? { nameEn: sanitizePlainText(parsed.data.nameEn, 160) } : {}),
      ...(parsed.data.priceEgp !== undefined ? { priceEgp: parsed.data.priceEgp } : {}),
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      ...(parsed.data.limitsJson ? { limitsJson: parsed.data.limitsJson } : {}),
    },
  });

  await recordAuditLog({
    actorId: auth.user.id,
    action: "SUBSCRIPTION_PLAN_UPDATED",
    entityType: "SUBSCRIPTION_PLAN",
    entityId: id,
    req,
    details: parsed.data,
  });

  return NextResponse.json({ plan: updated });
}
