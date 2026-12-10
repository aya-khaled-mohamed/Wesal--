import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const user = await prisma.user.findUnique({
    where: { id: auth.user.id },
    select: {
      id: true,
      email: true,
      phone: true,
      fullName: true,
      role: true,
      status: true,
      preferredLocale: true,
      emailVerifiedAt: true,
      createdAt: true,
      citizenProfile: true,
      journalistProfile: {
        include: { interests: true },
      },
      citizenStories: {
        select: {
          trackingCode: true,
          title: true,
          status: true,
          priority: true,
          village: true,
          detailedDescription: true,
          createdAt: true,
        },
      },
      subscriptions: {
        include: { plan: { select: { code: true, nameAr: true, nameEn: true } } },
      },
      payments: {
        select: {
          invoiceNumber: true,
          amountEgp: true,
          currency: true,
          status: true,
          provider: true,
          createdAt: true,
        },
      },
      notifications: {
        select: { type: true, titleAr: true, bodyAr: true, createdAt: true },
        take: 100,
      },
    },
  });

  await recordAuditLog({
    actorId: auth.user.id,
    action: "DATA_EXPORT_DOWNLOADED",
    entityType: "USER",
    entityId: auth.user.id,
    req,
  });

  return new NextResponse(
    JSON.stringify({ exportedAt: new Date().toISOString(), platform: "WESAL | وِصال", account: user }, null, 2),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="wesal-account-export-${auth.user.id.slice(0, 8)}.json"`,
      },
    }
  );
}
