import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword, recordAuditLog } from "@/lib/security";

const schema = z.object({
  token: z.string().min(10),
  newPassword: z.string().min(8).max(120),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters", errorAr: "يجب أن تتكون كلمة المرور من 8 أحرف على الأقل." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { passwordResetToken: parsed.data.token },
    });

    if (!user || !user.passwordResetExpires || user.passwordResetExpires < new Date()) {
      return NextResponse.json(
        { error: "Reset token invalid or expired", errorAr: "رابط إعادة التعيين غير صالح أو منتهي الصلاحية." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.newPassword);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          passwordResetToken: null,
          passwordResetExpires: null,
        },
      }),
      // Invalidate all existing sessions on password reset
      prisma.session.deleteMany({ where: { userId: user.id } }),
    ]);

    await recordAuditLog({
      actorId: user.id,
      action: "PASSWORD_RESET_COMPLETED",
      entityType: "USER",
      entityId: user.id,
      req,
    });

    return NextResponse.json({
      ok: true,
      messageAr: "تم تحديث كلمة المرور بنجاح، يمكنك الآن تسجيل الدخول.",
      messageEn: "Password updated successfully. You may now sign in.",
    });
  } catch (err) {
    console.error("POST /api/auth/reset-password error:", err);
    return NextResponse.json({ error: "Reset failed" }, { status: 500 });
  }
}
