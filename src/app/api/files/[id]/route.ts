import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { readStoredFile } from "@/lib/storage";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const type = req.nextUrl.searchParams.get("type");
  const user = await getCurrentUser();

  try {
    // Private Journalist Verification Document: strictly owner or ADMIN/MODERATOR
    if (type === "verification") {
      if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const doc = await prisma.verificationDocument.findUnique({
        where: { id },
        include: { journalistProfile: true },
      });
      if (!doc) {
        return NextResponse.json({ error: "Document not found" }, { status: 404 });
      }

      const isOwner = doc.journalistProfile.userId === user.id;
      const isStaff = user.role === "ADMIN" || user.role === "MODERATOR";
      if (!isOwner && !isStaff) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const buffer = await readStoredFile(doc.storagePath);
      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          "Content-Type": doc.mimeType,
          "Content-Disposition": `inline; filename="${encodeURIComponent(doc.originalName)}"`,
          "Cache-Control": "private, no-store",
        },
      });
    }

    // Standard Attachment
    const attachment = await prisma.attachment.findUnique({
      where: { id },
      include: { story: true },
    });
    if (!attachment) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    if (attachment.isPrivate) {
      if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const isUploader = attachment.uploaderId === user.id;
      const isStaff = user.role === "ADMIN" || user.role === "MODERATOR";
      const isStoryOwner = attachment.story?.citizenId === user.id;
      const isAssignedJournalist =
        attachment.story?.assignedJournalistId === user.id &&
        user.journalistProfile?.verificationStatus === "VERIFIED";

      // Also check if attachment belongs to a conversation message the user participates in
      let isMessageParticipant = false;
      if (!isUploader && !isStaff && !isStoryOwner && !isAssignedJournalist) {
        const msg = await prisma.message.findFirst({
          where: {
            attachmentId: attachment.id,
            conversation: {
              OR: [{ citizenId: user.id }, { journalistId: user.id }],
            },
          },
          select: { id: true },
        });
        isMessageParticipant = Boolean(msg);
      }

      if (!isUploader && !isStaff && !isStoryOwner && !isAssignedJournalist && !isMessageParticipant) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const buffer = await readStoredFile(attachment.storagePath);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": attachment.mimeType,
        "Content-Disposition": `inline; filename="${encodeURIComponent(attachment.originalName)}"`,
        "Cache-Control": attachment.isPrivate ? "private, no-store" : "public, max-age=86400",
      },
    });
  } catch (err) {
    console.error("GET /api/files/[id] error:", err);
    const code = (err as { code?: string; name?: string })?.code || (err as { name?: string })?.name || "";
    const msg = err instanceof Error ? err.message : "";
    if (
      code === "ENOENT" ||
      code === "NotFound" ||
      code === "NoSuchKey" ||
      /not found|no such key/i.test(msg)
    ) {
      return NextResponse.json({ error: "Stored file not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Unable to serve file" }, { status: 500 });
  }
}
