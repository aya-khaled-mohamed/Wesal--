import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { createNotification, recordAuditLog, sanitizePlainText } from "@/lib/security";

const schema = z.object({
  action: z.enum(["UPDATE_SETTING", "CREATE_CATEGORY", "TOGGLE_CATEGORY", "BROADCAST_NOTIFICATION"]),
  key: z.string().optional(),
  value: z.string().optional(),
  category: z
    .object({
      id: z.string().optional(),
      slug: z.string().optional(),
      nameAr: z.string().optional(),
      nameEn: z.string().optional(),
      isActive: z.boolean().optional(),
    })
    .optional(),
  broadcast: z
    .object({
      audience: z.enum(["ALL", "CITIZEN", "JOURNALIST"]),
      titleAr: z.string().min(3),
      titleEn: z.string().min(3),
      bodyAr: z.string().min(5),
      bodyEn: z.string().min(5),
    })
    .optional(),
});

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(["ADMIN"]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid settings action" }, { status: 400 });
  }

  const d = parsed.data;

  if (d.action === "UPDATE_SETTING" && d.key && d.value !== undefined) {
    const setting = await prisma.platformSetting.upsert({
      where: { key: d.key },
      create: { key: d.key, value: sanitizePlainText(d.value, 2000) },
      update: { value: sanitizePlainText(d.value, 2000) },
    });
    await recordAuditLog({
      actorId: auth.user.id,
      action: "PLATFORM_SETTING_UPDATED",
      entityType: "SETTING",
      entityId: d.key,
      req,
    });
    return NextResponse.json({ setting });
  }

  if (d.action === "CREATE_CATEGORY" && d.category?.slug && d.category.nameAr && d.category.nameEn) {
    const cat = await prisma.storyCategory.create({
      data: {
        slug: sanitizePlainText(d.category.slug, 60).toLowerCase().replace(/\s+/g, "-"),
        nameAr: sanitizePlainText(d.category.nameAr, 100),
        nameEn: sanitizePlainText(d.category.nameEn, 100),
        isActive: true,
      },
    });
    return NextResponse.json({ category: cat }, { status: 201 });
  }

  if (d.action === "TOGGLE_CATEGORY" && d.category?.id && d.category.isActive !== undefined) {
    const cat = await prisma.storyCategory.update({
      where: { id: d.category.id },
      data: { isActive: d.category.isActive },
    });
    return NextResponse.json({ category: cat });
  }

  if (d.action === "BROADCAST_NOTIFICATION" && d.broadcast) {
    const users = await prisma.user.findMany({
      where: {
        status: "ACTIVE",
        ...(d.broadcast.audience !== "ALL" ? { role: d.broadcast.audience } : {}),
      },
      select: { id: true },
    });
    for (const u of users) {
      await createNotification({
        userId: u.id,
        type: "SYSTEM",
        titleAr: sanitizePlainText(d.broadcast.titleAr, 180),
        titleEn: sanitizePlainText(d.broadcast.titleEn, 180),
        bodyAr: sanitizePlainText(d.broadcast.bodyAr, 1000),
        bodyEn: sanitizePlainText(d.broadcast.bodyEn, 1000),
      });
    }
    await recordAuditLog({
      actorId: auth.user.id,
      action: "ADMIN_BROADCAST_SENT",
      entityType: "NOTIFICATION",
      req,
      details: { audience: d.broadcast.audience, count: users.length },
    });
    return NextResponse.json({ sentCount: users.length });
  }

  return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
}
