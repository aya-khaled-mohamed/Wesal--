import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { generateInvoiceNumber, recordAuditLog } from "@/lib/security";
import { initiateEgyptianCheckout } from "@/lib/payments";

const checkoutSchema = z.object({
  planCode: z.string().min(1),
  provider: z.enum(["PAYMOB", "FAWRY", "BANK_TRANSFER"]).default("PAYMOB"),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid plan selection" }, { status: 400 });
    }

    const plan = await prisma.subscriptionPlan.findUnique({
      where: { code: parsed.data.planCode },
    });
    if (!plan || !plan.isActive) {
      return NextResponse.json({ error: "Plan not found or inactive" }, { status: 404 });
    }

    // Audience check: citizen plans for citizens, journalist plans for journalists
    if (auth.user.role === "CITIZEN" && plan.audience !== "CITIZEN") {
      return NextResponse.json(
        { error: "This plan is reserved for journalists", errorAr: "هذه الباقة مخصصة للصحفيين فقط." },
        { status: 403 }
      );
    }
    if (auth.user.role === "JOURNALIST" && plan.audience !== "JOURNALIST") {
      return NextResponse.json(
        { error: "This plan is reserved for citizens", errorAr: "هذه الباقة مخصصة لأصحاب القصص فقط." },
        { status: 403 }
      );
    }

    // FREE plan: immediate activation (no payment required)
    if (plan.priceEgp <= 0) {
      await prisma.userSubscription.updateMany({
        where: { userId: auth.user.id, status: "ACTIVE" },
        data: { status: "CANCELLED" },
      });

      const subscription = await prisma.userSubscription.create({
        data: {
          userId: auth.user.id,
          planId: plan.id,
          status: "ACTIVE",
          currentPeriodStart: new Date(),
        },
        include: { plan: true },
      });

      await recordAuditLog({
        actorId: auth.user.id,
        action: "SUBSCRIPTION_FREE_ACTIVATED",
        entityType: "SUBSCRIPTION",
        entityId: subscription.id,
        req,
        details: { planCode: plan.code },
      });

      return NextResponse.json({
        activated: true,
        subscription,
        messageAr: "تم تفعيل الباقة المجانية بنجاح.",
        messageEn: "Free plan activated successfully.",
      });
    }

    // PAID PLAN: NEVER fabricate paid status! Create PENDING_PAYMENT order + invoke real Paymob gateway adapter.
    const invoiceNumber = generateInvoiceNumber();

    const pendingSub = await prisma.userSubscription.create({
      data: {
        userId: auth.user.id,
        planId: plan.id,
        status: "PENDING_PAYMENT",
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    const checkout = await initiateEgyptianCheckout({
      amountEgp: plan.priceEgp,
      invoiceNumber,
      planName: plan.nameEn,
      userEmail: auth.user.email,
      userFullName: auth.user.fullName,
      userPhone: auth.user.phone,
      provider: parsed.data.provider,
    });

    const payment = await prisma.payment.create({
      data: {
        userId: auth.user.id,
        subscriptionId: pendingSub.id,
        provider: checkout.provider,
        providerOrderId: checkout.providerOrderId,
        amountEgp: plan.priceEgp,
        currency: "EGP",
        status: checkout.status,
        checkoutUrl: checkout.checkoutUrl,
        invoiceNumber,
        metadataJson: JSON.stringify({
          planCode: plan.code,
          configured: checkout.configured,
          requiredEnvVars: checkout.requiredEnvVars ?? [],
        }),
      },
    });

    await recordAuditLog({
      actorId: auth.user.id,
      action: "PAYMENT_CHECKOUT_INITIATED",
      entityType: "PAYMENT",
      entityId: payment.id,
      req,
      details: { invoiceNumber, amountEgp: plan.priceEgp, status: checkout.status },
    });

    return NextResponse.json(
      {
        activated: false,
        configured: checkout.configured,
        checkoutUrl: checkout.checkoutUrl,
        payment,
        messageAr: checkout.messageAr,
        messageEn: checkout.messageEn,
        requiredEnvVars: checkout.requiredEnvVars,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/subscriptions/checkout error:", err);
    return NextResponse.json(
      { error: "Unable to initiate payment checkout", errorAr: "تعذر بدء عملية الدفع حالياً." },
      { status: 500 }
    );
  }
}
