import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp, sanitizePlainText } from "@/lib/security";

const contactSchema = z.object({
  fullName: z.string().min(3).max(120),
  email: z.string().email().max(160),
  phone: z.string().max(25).optional().nullable(),
  category: z
    .enum(["GENERAL", "JOURNALIST_SUPPORT", "CITIZEN_SUPPORT", "MEDIA_PARTNERSHIP", "TECHNICAL"])
    .default("GENERAL"),
  subject: z.string().min(4).max(200),
  message: z.string().min(10).max(4000),
});

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`contact:${getClientIp(req)}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many messages. Please try later." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please fill out all required fields", errorAr: "يرجى استيفاء جميع الحقول المطلوبة." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const inquiry = await prisma.contactInquiry.create({
      data: {
        fullName: sanitizePlainText(d.fullName, 120),
        email: d.email.trim().toLowerCase(),
        phone: d.phone ? sanitizePlainText(d.phone, 25) : null,
        category: d.category,
        subject: sanitizePlainText(d.subject, 200),
        message: sanitizePlainText(d.message, 4000),
        status: "NEW",
      },
    });

    return NextResponse.json(
      {
        inquiry,
        messageAr: "تم استلام رسالتك بنجاح وسيتواصل معك فريق دعم وِصال قريباً.",
        messageEn: "Your message has been received. WESAL Support will reply shortly.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/contact error:", err);
    return NextResponse.json({ error: "Failed to submit message" }, { status: 500 });
  }
}
