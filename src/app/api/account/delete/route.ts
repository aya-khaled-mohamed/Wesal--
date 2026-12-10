import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { destroySession, requireAuth } from "@/lib/auth";
import { recordAuditLog, verifyPassword } from "@/lib/security";

export async function DELETE(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (auth.user.role === "ADMIN") {
    return NextResponse.json(
      { error: "Admin accounts cannot be self-deleted", errorAr: "لا يمكن حذف حساب المدير ذاتياً." },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json().catch(() => ({}))) as { password?: string };
    const dbUser = await prisma.user.findUnique({ where: { id: auth.user.id } });
    if (!dbUser || !body.password || !(await verifyPassword(body.password, dbUser.passwordHash))) {
      return NextResponse.json(
        { error: "Password confirmation failed", errorAr: "يرجى تأكيد كلمة المرور الصحيحة لحذف الحساب." },
        { status: 400 }
      );
    }

    await prisma.$transaction([
      prisma.session.deleteMany({ where: { userId: auth.user.id } }),
      prisma.user.update({
        where: { id: auth.user.id },
        data: {
          status: "DELETED",
          fullName: "حساب محذوف — وِصال",
          email: `deleted_${auth.user.id}@anonymized.wesal.local`,
          phone: null,
        },
      }),
    ]);

    await recordAuditLog({
      actorId: auth.user.id,
      action: "ACCOUNT_DELETED",
      entityType: "USER",
      entityId: auth.user.id,
      req,
    });

    await destroySession();

    return NextResponse.json({
      ok: true,
      messageAr: "تم حذف الحساب وإزالة البيانات الشخصية بنجاح.",
    });
  } catch (err) {
    console.error("DELETE /api/account/delete error:", err);
    return NextResponse.json({ error: "Account deletion failed" }, { status: 500 });
  }
}
