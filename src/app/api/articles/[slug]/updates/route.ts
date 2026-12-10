import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { recordAuditLog, sanitizePlainText } from "@/lib/security";

const updateSchema = z.object({
  title: z.string().min(5).max(200),
  content: z.string().min(10).max(4000),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { slug } = await context.params;
  const article = await prisma.publishedArticle.findUnique({ where: { slug } });
  if (!article) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  const isAuthor =
    article.journalistId === auth.user.id &&
    auth.user.journalistProfile?.verificationStatus === "VERIFIED";
  const isAdmin = auth.user.role === "ADMIN" || auth.user.role === "MODERATOR";

  if (!isAuthor && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update fields" }, { status: 400 });
  }

  const update = await prisma.articleUpdate.create({
    data: {
      articleId: article.id,
      authorId: auth.user.id,
      title: sanitizePlainText(parsed.data.title, 200),
      content: sanitizePlainText(parsed.data.content, 4000),
      isVerifiedUpdate: true,
    },
    include: { author: { select: { id: true, fullName: true } } },
  });

  await recordAuditLog({
    actorId: auth.user.id,
    action: "ARTICLE_VERIFIED_UPDATE_ADDED",
    entityType: "ARTICLE",
    entityId: article.id,
    req,
  });

  return NextResponse.json({ update }, { status: 201 });
}
