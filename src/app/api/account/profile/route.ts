import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { hashPassword, recordAuditLog, sanitizePlainText, verifyPassword } from "@/lib/security";
import { recalculateAllDiscoverableMatches } from "@/lib/matching";

const profileSchema = z.object({
  fullName: z.string().min(3).max(120).optional(),
  phone: z.string().max(25).optional().nullable(),
  preferredLocale: z.enum(["ar", "en"]).optional(),
  // Citizen fields
  areaId: z.string().optional().nullable(),
  village: z.string().max(120).optional().nullable(),
  bio: z.string().max(2000).optional().nullable(),
  allowJournalistContactDefault: z.boolean().optional(),
  confidentialityDefault: z.boolean().optional(),
  // Journalist fields
  mediaOrganization: z.string().max(160).optional(),
  professionalTitle: z.string().max(160).optional(),
  syndicateNumber: z.string().max(80).optional().nullable(),
  credentialsSummary: z.string().max(1500).optional().nullable(),
  yearsOfExperience: z.coerce.number().int().min(0).max(60).optional(),
  isAvailable: z.boolean().optional(),
  maxActiveInvestigations: z.coerce.number().int().min(1).max(20).optional(),
  showPublicContact: z.boolean().optional(),
  publicEmail: z.string().email().optional().nullable().or(z.literal("")),
  portfolioLinks: z.array(z.object({ title: z.string().max(120), url: z.string().url() })).optional(),
  specialtyCategoryIds: z.array(z.string()).optional(),
  coverageAreaIds: z.array(z.string()).optional(),
  keywords: z.string().max(400).optional(),
  // Optional password change
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(120).optional(),
});

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid profile data", errorAr: "بيانات الملف الشخصي غير صالحة.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const userUpdate: Record<string, unknown> = {};
    if (d.fullName) userUpdate.fullName = sanitizePlainText(d.fullName, 120);
    if (d.phone !== undefined) userUpdate.phone = d.phone ? sanitizePlainText(d.phone, 25) : null;
    if (d.preferredLocale) userUpdate.preferredLocale = d.preferredLocale;

    if (d.newPassword) {
      if (!d.currentPassword) {
        return NextResponse.json(
          { error: "Current password is required", errorAr: "يرجى إدخال كلمة المرور الحالية." },
          { status: 400 }
        );
      }
      const dbUser = await prisma.user.findUnique({ where: { id: auth.user.id } });
      if (!dbUser || !(await verifyPassword(d.currentPassword, dbUser.passwordHash))) {
        return NextResponse.json(
          { error: "Current password is incorrect", errorAr: "كلمة المرور الحالية غير صحيحة." },
          { status: 400 }
        );
      }
      userUpdate.passwordHash = await hashPassword(d.newPassword);
    }

    if (Object.keys(userUpdate).length > 0) {
      await prisma.user.update({ where: { id: auth.user.id }, data: userUpdate });
    }

    if (auth.user.role === "CITIZEN") {
      await prisma.citizenProfile.upsert({
        where: { userId: auth.user.id },
        create: {
          userId: auth.user.id,
          areaId: d.areaId ?? null,
          village: d.village ? sanitizePlainText(d.village, 120) : null,
          bio: d.bio ? sanitizePlainText(d.bio, 2000) : null,
          allowJournalistContactDefault: d.allowJournalistContactDefault ?? true,
          confidentialityDefault: d.confidentialityDefault ?? false,
        },
        update: {
          ...(d.areaId !== undefined ? { areaId: d.areaId || null } : {}),
          ...(d.village !== undefined ? { village: d.village ? sanitizePlainText(d.village, 120) : null } : {}),
          ...(d.bio !== undefined ? { bio: d.bio ? sanitizePlainText(d.bio, 2000) : null } : {}),
          ...(d.allowJournalistContactDefault !== undefined
            ? { allowJournalistContactDefault: d.allowJournalistContactDefault }
            : {}),
          ...(d.confidentialityDefault !== undefined
            ? { confidentialityDefault: d.confidentialityDefault }
            : {}),
        },
      });
    }

    if (auth.user.role === "JOURNALIST" && auth.user.journalistProfile) {
      const jpId = auth.user.journalistProfile.id;
      await prisma.journalistProfile.update({
        where: { id: jpId },
        data: {
          ...(d.mediaOrganization ? { mediaOrganization: sanitizePlainText(d.mediaOrganization, 160) } : {}),
          ...(d.professionalTitle ? { professionalTitle: sanitizePlainText(d.professionalTitle, 160) } : {}),
          ...(d.syndicateNumber !== undefined
            ? { syndicateNumber: d.syndicateNumber ? sanitizePlainText(d.syndicateNumber, 80) : null }
            : {}),
          ...(d.credentialsSummary !== undefined
            ? { credentialsSummary: d.credentialsSummary ? sanitizePlainText(d.credentialsSummary, 1500) : null }
            : {}),
          ...(d.bio !== undefined ? { bio: d.bio ? sanitizePlainText(d.bio, 2000) : null } : {}),
          ...(d.yearsOfExperience !== undefined ? { yearsOfExperience: d.yearsOfExperience } : {}),
          ...(d.isAvailable !== undefined ? { isAvailable: d.isAvailable } : {}),
          ...(d.maxActiveInvestigations !== undefined
            ? { maxActiveInvestigations: d.maxActiveInvestigations }
            : {}),
          ...(d.showPublicContact !== undefined ? { showPublicContact: d.showPublicContact } : {}),
          ...(d.publicEmail !== undefined ? { publicEmail: d.publicEmail || null } : {}),
          ...(d.portfolioLinks ? { portfolioLinksJson: JSON.stringify(d.portfolioLinks) } : {}),
        },
      });

      if (d.specialtyCategoryIds || d.coverageAreaIds) {
        await prisma.journalistInterest.deleteMany({ where: { journalistProfileId: jpId } });
        const rows: Array<{
          journalistProfileId: string;
          categoryId?: string;
          areaId?: string;
          keywords?: string;
        }> = [];
        for (const catId of d.specialtyCategoryIds ?? []) {
          rows.push({
            journalistProfileId: jpId,
            categoryId: catId,
            keywords: d.keywords ? sanitizePlainText(d.keywords, 400) : undefined,
          });
        }
        for (const areaId of d.coverageAreaIds ?? []) {
          rows.push({ journalistProfileId: jpId, areaId });
        }
        if (rows.length > 0) {
          await prisma.journalistInterest.createMany({ data: rows });
        }
        // Recalculate recommendations when verified journalist updates beats/areas
        if (auth.user.journalistProfile.verificationStatus === "VERIFIED") {
          await recalculateAllDiscoverableMatches();
        }
      }
    }

    await recordAuditLog({
      actorId: auth.user.id,
      action: "PROFILE_UPDATED",
      entityType: "USER",
      entityId: auth.user.id,
      req,
    });

    return NextResponse.json({ ok: true, messageAr: "تم تحديث الملف الشخصي بنجاح." });
  } catch (err) {
    console.error("PATCH /api/account/profile error:", err);
    return NextResponse.json({ error: "Profile update failed" }, { status: 500 });
  }
}
