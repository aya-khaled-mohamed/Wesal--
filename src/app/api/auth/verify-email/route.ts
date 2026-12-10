import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { recordAuditLog } from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    const { token } = (await req.json()) as { token?: string };
    if (!token || token.length < 10) {
      return NextResponse.json(
        { error: "Invalid verification token", errorAr: "رابط التأكيد غير صالح." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { emailVerifyToken: token } });
    if (!user) {
      return NextResponse.json(
        { error: "Verification link expired or already used", errorAr: "رابط التأكيد منتهي الصلاحية أو تم استخدامه مسبقاً." },
        { status: 404 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerifiedAt: new Date(),
        emailVerifyToken: null,
      },
    });

    await recordAuditLog({
      actorId: user.id,
      action: "EMAIL_VERIFIED",
      entityType: "USER",
      entityId: user.id,
      req,
    });

    return NextResponse.json({ ok: true, messageAr: "تم تأكيد البريد الإلكتروني بنجاح." });
  } catch (err) {
    console.error("POST /api/auth/verify-email error:", err);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
