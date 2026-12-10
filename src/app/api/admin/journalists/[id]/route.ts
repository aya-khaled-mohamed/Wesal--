import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { createNotification, recordAuditLog, sanitizePlainText } from "@/lib/security";
import { recalculateAllDiscoverableMatches } from "@/lib/matching";

const schema = z.object({
  verificationStatus: z.enum(["PENDING", "UNDER_REVIEW", "VERIFIED", "REJECTED", "SUSPENDED"]),
  verificationNotes: z.string().max(1500).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["ADMIN", "MODERATOR"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid verification action" }, { status: 400 });
  }

  const profile = await prisma.journalistProfile.findUnique({ where: { id } });
  if (!profile) {
    return NextResponse.json({ error: "Journalist profile not found" }, { status: 404 });
  }

  const { verificationStatus, verificationNotes } = parsed.data;
  const cleanNotes = verificationNotes ? sanitizePlainText(verificationNotes, 1500) : null;

  const updated = await prisma.journalistProfile.update({
    where: { id },
    data: {
      verificationStatus,
      verificationNotes: cleanNotes,
      verifiedById: verificationStatus === "VERIFIED" ? auth.user.id : profile.verifiedById,
      verifiedAt: verificationStatus === "VERIFIED" ? new Date() : profile.verifiedAt,
    },
  });

  // Update attached verification documents status accordingly
  if (verificationStatus === "VERIFIED" || verificationStatus === "REJECTED") {
    await prisma.verificationDocument.updateMany({
      where: { journalistProfileId: id, status: "PENDING" },
      data: {
        status: verificationStatus === "VERIFIED" ? "APPROVED" : "REJECTED",
        reviewerNotes: cleanNotes,
      },
    });
  }

  await prisma.moderationAction.create({
    data: {
      moderatorId: auth.user.id,
      targetType: "JOURNALIST",
      targetId: id,
      action: `VERIFICATION_${verificationStatus}`,
      reason: cleanNotes,
    },
  });

  const statusNotifMap: Record<string, { ar: string; en: string }> = {
    VERIFIED: {
      ar: "تهانينا! تم توثيق حسابك كصحفي معتمد في منصة وِصال.",
      en: "Congratulations! Your journalist account is now verified on WESAL.",
    },
    UNDER_REVIEW: {
      ar: "مستنداتك قيد المراجعة الدقيقة من قِبل لجنة التوثيق في وِصال.",
      en: "Your credentials are under review by WESAL's verification team.",
    },
    REJECTED: {
      ar: `لم يتم قبول طلب التوثيق حالياً. ${cleanNotes ? `ملاحظات اللجنة: ${cleanNotes}` : ""}`,
      en: `Verification was not approved at this time. ${cleanNotes ?? ""}`,
    },
    SUSPENDED: {
      ar: `تم تعليق صلاحيات الصحفي مؤقتاً. ${cleanNotes ?? ""}`,
      en: `Journalist verification has been temporarily suspended. ${cleanNotes ?? ""}`,
    },
    PENDING: {
      ar: "حالة التوثيق بانتظار استكمال المستندات.",
      en: "Verification status set to pending documents.",
    },
  };

  const msg = statusNotifMap[verificationStatus];
  await createNotification({
    userId: profile.userId,
    type: "VERIFICATION",
    titleAr: "تحديث حالة توثيق حساب الصحفي",
    titleEn: "Journalist Verification Status Update",
    bodyAr: msg.ar,
    bodyEn: msg.en,
    linkUrl: "/dashboard/journalist",
  });

  if (verificationStatus === "VERIFIED") {
    await recalculateAllDiscoverableMatches();
  }

  await recordAuditLog({
    actorId: auth.user.id,
    action: `JOURNALIST_VERIFICATION_${verificationStatus}`,
    entityType: "JOURNALIST",
    entityId: id,
    req,
    details: { notes: cleanNotes },
  });

  return NextResponse.json({ profile: updated });
}
