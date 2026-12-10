import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const activeSub = await prisma.userSubscription.findFirst({
    where: { userId: auth.user.id, status: "ACTIVE" },
    include: { plan: true },
  });

  if (!activeSub) {
    return NextResponse.json({ error: "No active subscription found" }, { status: 404 });
  }

  if (activeSub.plan.tier === "FREE") {
    return NextResponse.json(
      { error: "You are already on the free plan", errorAr: "أنت بالفعل على الباقة المجانية." },
      { status: 400 }
    );
  }

  await prisma.userSubscription.update({
    where: { id: activeSub.id },
    data: { cancelAtPeriodEnd: true, status: "CANCELLED" },
  });

  // Restore user to audience FREE plan automatically
  const fallbackCode = auth.user.role === "JOURNALIST" ? "JOURNALIST_FREE" : "CITIZEN_FREE";
  const freePlan = await prisma.subscriptionPlan.findUnique({ where: { code: fallbackCode } });
  if (freePlan) {
    await prisma.userSubscription.create({
      data: {
        userId: auth.user.id,
        planId: freePlan.id,
        status: "ACTIVE",
      },
    });
  }

  await recordAuditLog({
    actorId: auth.user.id,
    action: "SUBSCRIPTION_CANCELLED",
    entityType: "SUBSCRIPTION",
    entityId: activeSub.id,
    req,
  });

  return NextResponse.json({
    ok: true,
    messageAr: "تم إلغاء الاشتراك المتقدم والعودة للباقة المجانية بنجاح.",
    messageEn: "Subscription cancelled and reverted to the Free plan.",
  });
}
