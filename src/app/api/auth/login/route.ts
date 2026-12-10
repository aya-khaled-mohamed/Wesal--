import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession } from "@/lib/auth";
import {
  checkRateLimit,
  getClientIp,
  recordAuditLog,
  verifyPassword,
} from "@/lib/security";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`login:${ip}`, 20, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Try again in 15 minutes.", errorAr: "محاولات دخول كثيرة، يرجى الانتظار قليلاً." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email and password", errorAr: "يرجى إدخال البريد الإلكتروني وكلمة المرور بشكل صحيح." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
      include: { journalistProfile: true },
    });

    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      return NextResponse.json(
        { error: "Invalid email or password", errorAr: "البريد الإلكتروني أو كلمة المرور غير صحيحة." },
        { status: 401 }
      );
    }

    if (user.status !== "ACTIVE") {
      return NextResponse.json(
        {
          error: "This account is currently suspended or inactive",
          errorAr: "هذا الحساب موقوف حالياً، يرجى التواصل مع إدارة منصة وِصال.",
        },
        { status: 403 }
      );
    }

    await createSession(user.id, req);

    await recordAuditLog({
      actorId: user.id,
      action: "USER_LOGIN",
      entityType: "USER",
      entityId: user.id,
      req,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        verificationStatus: user.journalistProfile?.verificationStatus ?? null,
      },
    });
  } catch (err) {
    console.error("POST /api/auth/login error:", err);
    return NextResponse.json(
      { error: "Login failed", errorAr: "حدث خطأ أثناء تسجيل الدخول." },
      { status: 500 }
    );
  }
}
