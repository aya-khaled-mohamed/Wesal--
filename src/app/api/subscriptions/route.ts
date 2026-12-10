import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();

  const plans = await prisma.subscriptionPlan.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  const formattedPlans = plans.map((p) => ({
    ...p,
    featuresAr: JSON.parse(p.featuresArJson || "[]") as string[],
    featuresEn: JSON.parse(p.featuresEnJson || "[]") as string[],
    limits: JSON.parse(p.limitsJson || "{}") as Record<string, unknown>,
  }));

  let currentSubscription = null;
  let payments: unknown[] = [];

  if (user) {
    const [sub, userPayments] = await Promise.all([
      prisma.userSubscription.findFirst({
        where: { userId: user.id, status: { in: ["ACTIVE", "PENDING_PAYMENT"] } },
        orderBy: { createdAt: "desc" },
        include: { plan: true },
      }),
      prisma.payment.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
    ]);
    currentSubscription = sub;
    payments = userPayments;
  }

  return NextResponse.json({
    plans: formattedPlans,
    currentSubscription,
    payments,
    paymobConfigured: Boolean(
      process.env.PAYMOB_SECRET_KEY && process.env.PAYMOB_PUBLIC_KEY && process.env.PAYMOB_INTEGRATION_ID
    ),
  });
}
