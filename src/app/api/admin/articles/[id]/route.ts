import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { recordAuditLog } from "@/lib/security";

const schema = z.object({
  status: z.enum(["DRAFT", "UNDER_REVIEW", "PUBLISHED", "ARCHIVED"]).optional(),
  isFeatured: z.boolean().optional(),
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
    return NextResponse.json({ error: "Invalid article update" }, { status: 400 });
  }

  const updated = await prisma.publishedArticle.update({
    where: { id },
    data: {
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(parsed.data.status === "PUBLISHED" ? { publishedAt: new Date() } : {}),
      ...(parsed.data.isFeatured !== undefined ? { isFeatured: parsed.data.isFeatured } : {}),
    },
  });

  await recordAuditLog({
    actorId: auth.user.id,
    action: "ADMIN_ARTICLE_MODERATED",
    entityType: "ARTICLE",
    entityId: id,
    req,
    details: parsed.data,
  });

  return NextResponse.json({ article: updated });
}
