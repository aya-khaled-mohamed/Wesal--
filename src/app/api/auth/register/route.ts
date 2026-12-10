import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession } from "@/lib/auth";
import {
  checkRateLimit,
  generateRandomToken,
  getClientIp,
  hashPassword,
  recordAuditLog,
  sanitizePlainText,
} from "@/lib/security";
import { sendEmail } from "@/lib/mailer";

const registerSchema = z.object({
  fullName: z.string().min(3).max(120),
  email: z.string().email().max(160),
  phone: z.string().min(8).max(25).optional().or(z.literal("")),
  password: z.string().min(8).max(120),
  role: z.enum(["CITIZEN", "JOURNALIST"]).default("CITIZEN"),
  areaId: z.string().optional(),
  village: z.string().max(120).optional(),
  // Journalist-specific fields
  mediaOrganization: z.string().max(160).optional(),
  professionalTitle: z.string().max(160).optional(),
  syndicateNumber: z.string().max(80).optional(),
  credentialsSummary: z.string().max(1500).optional(),
  bio: z.string().max(2000).optional(),
  yearsOfExperience: z.coerce.number().int().min(0).max(60).optional(),
  portfolioLinks: z
    .array(z.object({ title: z.string().max(120), url: z.string().url() }))
    .optional(),
  specialtyCategoryIds: z.array(z.string()).optional(),
  coverageAreaIds: z.array(z.string()).optional(),
  keywords: z.string().max(400).optional(),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`register:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later.", errorAr: "محاولات تسجيل كثيرة جداً، يرجى المحاولة لاحقاً." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid registration input",
          errorAr: "يرجى التحقق من صحة البيانات المدخلة (كلمة المرور 8 أحرف على الأقل).",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const normalizedEmail = data.email.trim().toLowerCase();
    const normalizedPhone = data.phone?.trim() || null;

    const existingEmail = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingEmail) {
      return NextResponse.json(
        { error: "Email already registered", errorAr: "هذا البريد الإلكتروني مسجل بالفعل." },
        { status: 409 }
      );
    }

    if (normalizedPhone) {
      const existingPhone = await prisma.user.findUnique({ where: { phone: normalizedPhone } });
      if (existingPhone) {
        return NextResponse.json(
          { error: "Phone number already registered", errorAr: "رقم الهاتف مسجل بالفعل." },
          { status: 409 }
        );
      }
    }

    if (data.role === "JOURNALIST" && (!data.mediaOrganization?.trim() || !data.professionalTitle?.trim())) {
      return NextResponse.json(
        {
          error: "Media organization and professional title are required for journalists",
          errorAr: "يرجى إدخال المؤسسة الإعلامية والمسمى المهني للصحفي.",
        },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(data.password);
    const emailVerifyToken = generateRandomToken(24);

    const user = await prisma.user.create({
      data: {
        fullName: sanitizePlainText(data.fullName, 120),
        email: normalizedEmail,
        phone: normalizedPhone,
        passwordHash,
        role: data.role,
        status: "ACTIVE",
        emailVerifyToken,
      },
    });

    if (data.role === "CITIZEN") {
      await prisma.citizenProfile.create({
        data: {
          userId: user.id,
          areaId: data.areaId || null,
          village: data.village ? sanitizePlainText(data.village, 120) : null,
        },
      });
    } else {
      // Journalists ALWAYS start with PENDING verification (admin-verified only, never automatic!)
      const jp = await prisma.journalistProfile.create({
        data: {
          userId: user.id,
          mediaOrganization: sanitizePlainText(data.mediaOrganization ?? "", 160),
          professionalTitle: sanitizePlainText(data.professionalTitle ?? "", 160),
          syndicateNumber: data.syndicateNumber ? sanitizePlainText(data.syndicateNumber, 80) : null,
          credentialsSummary: data.credentialsSummary
            ? sanitizePlainText(data.credentialsSummary, 1500)
            : null,
          bio: data.bio ? sanitizePlainText(data.bio, 2000) : null,
          yearsOfExperience: data.yearsOfExperience ?? 0,
          portfolioLinksJson: JSON.stringify(data.portfolioLinks ?? []),
          verificationStatus: "PENDING",
          isAvailable: true,
        },
      });

      const interestsToCreate: Array<{
        journalistProfileId: string;
        categoryId?: string;
        areaId?: string;
        keywords?: string;
      }> = [];

      for (const catId of data.specialtyCategoryIds ?? []) {
        interestsToCreate.push({
          journalistProfileId: jp.id,
          categoryId: catId,
          keywords: data.keywords ? sanitizePlainText(data.keywords, 400) : undefined,
        });
      }
      for (const areaId of data.coverageAreaIds ?? []) {
        interestsToCreate.push({
          journalistProfileId: jp.id,
          areaId,
        });
      }
      if (interestsToCreate.length > 0) {
        await prisma.journalistInterest.createMany({ data: interestsToCreate });
      }
    }

    // Assign default FREE subscription plan
    const defaultPlanCode = data.role === "JOURNALIST" ? "JOURNALIST_FREE" : "CITIZEN_FREE";
    const freePlan = await prisma.subscriptionPlan.findUnique({ where: { code: defaultPlanCode } });
    if (freePlan) {
      await prisma.userSubscription.create({
        data: {
          userId: user.id,
          planId: freePlan.id,
          status: "ACTIVE",
        },
      });
    }

    // Create DB-backed login session
    await createSession(user.id, req);

    const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/auth/verify-email?token=${emailVerifyToken}`;
    const mailResult = await sendEmail({
      to: user.email,
      subject: "تأكيد البريد الإلكتروني — منصة وِصال | WESAL",
      text: `مرحباً ${user.fullName}، يرجى تأكيد بريدك الإلكتروني عبر الرابط: ${verifyUrl}`,
      actionUrl: verifyUrl,
    });

    await recordAuditLog({
      actorId: user.id,
      action: "USER_REGISTERED",
      entityType: "USER",
      entityId: user.id,
      req,
      details: { role: user.role },
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          verificationStatus: data.role === "JOURNALIST" ? "PENDING" : null,
        },
        emailVerification: {
          sent: mailResult.delivered,
          provider: mailResult.provider,
          devVerifyUrl: mailResult.previewUrl,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/auth/register error:", err);
    return NextResponse.json(
      { error: "Registration failed", errorAr: "تعذر إتمام التسجيل، يرجى المحاولة مجدداً." },
      { status: 500 }
    );
  }
}
