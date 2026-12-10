import crypto from "crypto";

export interface CheckoutInput {
  amountEgp: number;
  invoiceNumber: string;
  planName: string;
  userEmail: string;
  userFullName: string;
  userPhone?: string | null;
  provider?: "PAYMOB" | "FAWRY" | "BANK_TRANSFER";
}

export interface CheckoutResult {
  configured: boolean;
  provider: string;
  status: "REQUIRES_ACTION" | "PENDING_CONFIGURATION";
  providerOrderId: string | null;
  checkoutUrl: string | null;
  messageAr: string;
  messageEn: string;
  requiredEnvVars?: string[];
}

/**
 * Modular Egyptian Payment Provider Service (Paymob Intention API v1)
 *
 * IMPORTANT ETHICAL & PRODUCTION RULE:
 * - Never fabricates a "PAID" payment when gateway keys are missing.
 * - Activates live Paymob checkout automatically once environment credentials are provided.
 */
export async function initiateEgyptianCheckout(input: CheckoutInput): Promise<CheckoutResult> {
  const provider = input.provider ?? "PAYMOB";

  if (provider !== "PAYMOB") {
    return {
      configured: false,
      provider,
      status: "PENDING_CONFIGURATION",
      providerOrderId: null,
      checkoutUrl: null,
      messageAr:
        "تم إنشاء طلب الفاتورة بنجاح بانتظار تفعيل بوابة الدفع المختارة أو التحقق من التحويل الإداري. لم يتم خصم أي مبلغ.",
      messageEn:
        "Invoice order recorded as pending. Configure the selected payment provider or confirm manual bank transfer via Admin.",
    };
  }

  const secretKey = process.env.PAYMOB_SECRET_KEY?.trim();
  const publicKey = process.env.PAYMOB_PUBLIC_KEY?.trim();
  const integrationId = process.env.PAYMOB_INTEGRATION_ID?.trim();
  const baseUrl = (process.env.PAYMOB_BASE_URL || "https://accept.paymob.com").replace(/\/$/, "");

  if (!secretKey || !publicKey || !integrationId) {
    return {
      configured: false,
      provider: "PAYMOB",
      status: "PENDING_CONFIGURATION",
      providerOrderId: null,
      checkoutUrl: null,
      requiredEnvVars: [
        "PAYMOB_SECRET_KEY",
        "PAYMOB_PUBLIC_KEY",
        "PAYMOB_INTEGRATION_ID",
        "PAYMOB_HMAC_SECRET",
      ],
      messageAr:
        "تم تسجيل طلب الاشتراك وإصدار فاتورة مبدئية بحالة «بانتظار الدفع». لتفعيل الدفع الإلكتروني الفوري عبر Paymob (بطاقات بنكية / ميزة / محافظ إلكترونية)، يجب ضبط مفاتيح الربط في متغيرات البيئة.",
      messageEn:
        "Subscription order created with status PENDING_CONFIGURATION. Configure Paymob credentials in .env to enable live Egyptian checkout (Cards / Meeza / Mobile Wallets). Payment is NOT simulated.",
    };
  }

  // Real Paymob Unified Intention API v1 call
  const amountCents = Math.round(input.amountEgp * 100);
  const [firstName, ...rest] = input.userFullName.trim().split(" ");
  const lastName = rest.join(" ") || "WESAL";

  const response = await fetch(`${baseUrl}/v1/intention/`, {
    method: "POST",
    headers: {
      Authorization: `Token ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountCents,
      currency: "EGP",
      payment_methods: [Number(integrationId)],
      items: [
        {
          name: input.planName,
          amount: amountCents,
          description: `WESAL Qena Subscription (${input.invoiceNumber})`,
          quantity: 1,
        },
      ],
      billing_data: {
        first_name: firstName || "WESAL",
        last_name: lastName,
        phone_number: input.userPhone || "+201000000000",
        email: input.userEmail,
        country: "EG",
        city: "Qena",
        state: "Qena",
      },
      special_reference: input.invoiceNumber,
      notification_url: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/payments/webhook`,
      redirection_url: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/subscriptions?invoice=${input.invoiceNumber}`,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Paymob intention failed (${response.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await response.json()) as {
    id?: string;
    client_secret?: string;
  };

  if (!data.client_secret) {
    throw new Error("Paymob did not return a client_secret");
  }

  const checkoutUrl = `${baseUrl}/unifiedcheckout/?publicKey=${encodeURIComponent(
    publicKey
  )}&clientSecret=${encodeURIComponent(data.client_secret)}`;

  return {
    configured: true,
    provider: "PAYMOB",
    status: "REQUIRES_ACTION",
    providerOrderId: data.id ?? input.invoiceNumber,
    checkoutUrl,
    messageAr: "تم تجهيز رابط الدفع الآمن عبر Paymob. جارٍ التوجيه لإتمام العملية.",
    messageEn: "Secure Paymob checkout session created. Redirecting to complete payment.",
  };
}

/**
 * Verifies Paymob HMAC-SHA512 webhook signature per Paymob official specification.
 */
export function verifyPaymobHmac(
  obj: Record<string, unknown>,
  receivedHmac: string | null
): boolean {
  const secret = process.env.PAYMOB_HMAC_SECRET?.trim();
  if (!secret || !receivedHmac) return false;

  const order = (obj.order as Record<string, unknown>) ?? {};
  const sourceData = (obj.source_data as Record<string, unknown>) ?? {};

  const concatenated = [
    obj.amount_cents,
    obj.created_at,
    obj.currency,
    obj.error_occured,
    obj.has_parent_transaction,
    obj.id,
    obj.integration_id,
    obj.is_3d_secure,
    obj.is_auth,
    obj.is_capture,
    obj.is_refunded,
    obj.is_standalone_payment,
    obj.is_voided,
    order.id,
    obj.owner,
    obj.pending,
    sourceData.pan,
    sourceData.sub_type,
    sourceData.type,
    obj.success,
  ]
    .map((v) => (v === undefined || v === null ? "" : String(v)))
    .join("");

  const expected = crypto
    .createHmac("sha512", secret)
    .update(concatenated)
    .digest("hex");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, "hex"),
      Buffer.from(receivedHmac, "hex")
    );
  } catch {
    return false;
  }
}
