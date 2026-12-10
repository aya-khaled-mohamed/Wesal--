import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { checkRateLimit, generateRandomToken, getClientIp, recordAuditLog } from "@/lib/security";
import { sendEmail } from "@/lib/mailer";

const schema = z.object({ email: z.string().email() });

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`forgot:${ip}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email", errorAr: "بريد إلكتروني غير صالح." }, { status: 400 });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });

    // Always return non-enumerating success message
    let devResetUrl: string | undefined;
    if (user && user.status === "ACTIVE") {
      const token = generateRandomToken(24);
      const expires = new Date(Date.now() + 60 * 60 * 1000);
      await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordResetToken: token,
          passwordResetExpires: expires,
        },
      });

      const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/auth/reset-password?token=${token}`;
      const mail = await sendEmail({
        to: user.email,
        subject: "إعادة تعيين كلمة المرور — منصة وِصال | WESAL",
        text: `لإعادة تعيين كلمة المرور، افتح الرابط التالي (صالح لمدة ساعة): ${resetUrl}`,
        actionUrl: resetUrl,
      });
      devResetUrl = mail.previewUrl;

      await recordAuditLog({
        actorId: user.id,
        action: "PASSWORD_RESET_REQUESTED",
        entityType: "USER",
        entityId: user.id,
        req,
      });
    }

    return NextResponse.json({
      ok: true,
      messageAr: "إذا كان البريد الإلكتروني مسجلاً لدينا، فقد تم إنشاء رابط إعادة تعيين كلمة المرور.",
      messageEn: "If this email is registered, a password reset link has been created.",
      devResetUrl,
    });
  } catch (err) {
    console.error("POST /api/auth/forgot-password error:", err);
    return NextResponse.json({ error: "Request failed" }, { status: 500 });
  }
}
