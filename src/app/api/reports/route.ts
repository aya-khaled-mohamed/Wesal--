import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit, getClientIp, recordAuditLog, sanitizePlainText } from "@/lib/security";

const reportSchema = z.object({
  targetType: z.enum(["STORY", "ARTICLE", "USER", "MESSAGE", "TECHNICAL"]),
  targetId: z.string().max(120).optional().nullable(),
  category: z.enum(["MISINFORMATION", "HARASSMENT", "PRIVACY_VIOLATION", "TECHNICAL_BUG", "OTHER"]),
  subject: z.string().min(4).max(200),
  description: z.string().min(10).max(4000),
  reporterEmail: z.string().email().optional().nullable().or(z.literal("")),
});

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`report:${getClientIp(req)}`, 12, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many reports submitted" }, { status: 429 });
  }

  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please complete all report details", errorAr: "يرجى استيفاء تفاصيل البلاغ المطلوبة." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const report = await prisma.report.create({
      data: {
        reporterId: user?.id ?? null,
        reporterEmail: user?.email ?? (d.reporterEmail || null),
        targetType: d.targetType,
        targetId: d.targetId ?? null,
        category: d.category,
        subject: sanitizePlainText(d.subject, 200),
        description: sanitizePlainText(d.description, 4000),
        status: "OPEN",
      },
    });

    await recordAuditLog({
      actorId: user?.id ?? null,
      action: "REPORT_SUBMITTED",
      entityType: "REPORT",
      entityId: report.id,
      req,
      details: { targetType: d.targetType, category: d.category },
    });

    return NextResponse.json(
      {
        report,
        messageAr: "تم تسجيل البلاغ بنجاح وستتم مراجعته من فريق الإشراف.",
        messageEn: "Report submitted and queued for editorial review.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/reports error:", err);
    return NextResponse.json({ error: "Failed to submit report" }, { status: 500 });
  }
}
