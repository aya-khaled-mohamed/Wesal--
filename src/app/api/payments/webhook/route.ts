import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPaymobHmac } from "@/lib/payments";
import { createNotification, recordAuditLog } from "@/lib/security";

/**
 * POST /api/payments/webhook
 * Genuine Paymob Transaction Callback handler with HMAC-SHA512 signature verification.
 * Activates a paid subscription ONLY when Paymob cryptographically confirms payment success.
 */
export async function POST(req: NextRequest) {
  try {
    const hmac = req.nextUrl.searchParams.get("hmac");
    const payload = (await req.json()) as { obj?: Record<string, unknown> };
    const obj = payload.obj;

    if (!obj || !verifyPaymobHmac(obj, hmac)) {
      return NextResponse.json({ error: "Invalid Paymob HMAC signature" }, { status: 401 });
    }

    const order = (obj.order as Record<string, unknown>) ?? {};
    const merchantOrderId = String(order.merchant_order_id ?? obj.special_reference ?? "");
    const transactionId = String(obj.id ?? "");
    const success = obj.success === true || obj.success === "true";

    const payment = await prisma.payment.findFirst({
      where: {
        OR: [
          { invoiceNumber: merchantOrderId },
          { providerOrderId: String(order.id ?? "") },
        ],
      },
      include: { subscription: { include: { plan: true } } },
    });

    if (!payment) {
      return NextResponse.json({ error: "Payment order not found" }, { status: 404 });
    }

    if (success) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "PAID",
          providerTransactionId: transactionId || undefined,
          paidAt: new Date(),
        },
      });

      if (payment.subscriptionId) {
        // Cancel previous active subscriptions and activate this verified paid subscription
        await prisma.userSubscription.updateMany({
          where: {
            userId: payment.userId,
            status: "ACTIVE",
            id: { not: payment.subscriptionId },
          },
          data: { status: "CANCELLED" },
        });

        await prisma.userSubscription.update({
          where: { id: payment.subscriptionId },
          data: {
            status: "ACTIVE",
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            providerRef: transactionId || undefined,
          },
        });
      }

      await createNotification({
        userId: payment.userId,
        type: "SYSTEM",
        titleAr: "تم تأكيد الدفع وتفعيل باقتك بنجاح",
        titleEn: "Payment Confirmed & Subscription Activated",
        bodyAr: `تم تأكيد الفاتورة رقم ${payment.invoiceNumber} بمبلغ ${payment.amountEgp} جنيه مصري.`,
        bodyEn: `Invoice ${payment.invoiceNumber} (${payment.amountEgp} EGP) has been confirmed.`,
        linkUrl: "/subscriptions",
      });

      await recordAuditLog({
        actorId: payment.userId,
        action: "PAYMENT_CONFIRMED_WEBHOOK",
        entityType: "PAYMENT",
        entityId: payment.id,
        req,
        details: { transactionId, amountEgp: payment.amountEgp },
      });
    } else {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED", providerTransactionId: transactionId || undefined },
      });
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("POST /api/payments/webhook error:", err);
    return NextResponse.json({ error: "Webhook processing error" }, { status: 500 });
  }
}
