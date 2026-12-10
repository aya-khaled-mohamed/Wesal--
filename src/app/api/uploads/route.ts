import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { saveUploadedFile } from "@/lib/storage";
import { checkRateLimit, getClientIp, recordAuditLog, sanitizePlainText } from "@/lib/security";
import { DOCUMENT_TYPES } from "@/lib/constants";

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const ip = getClientIp(req);
  const rl = checkRateLimit(`upload:${auth.user.id}:${ip}`, 25, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Upload rate limit exceeded", errorAr: "تم تجاوز الحد المسموح للرفع مؤقتاً." },
      { status: 429 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const purpose = String(formData.get("purpose") || "story"); // story | verification | message | article
    const storyId = formData.get("storyId") ? String(formData.get("storyId")) : null;
    const caption = formData.get("caption") ? sanitizePlainText(String(formData.get("caption")), 240) : null;
    const documentType = String(formData.get("documentType") || "SYNDICATE_CARD");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No file provided", errorAr: "يرجى اختيار ملف للرفع." },
        { status: 400 }
      );
    }

    // Enforce user's plan max upload MB if configured
    const planLimits = auth.user.activeSubscription?.limits as { maxUploadMb?: number } | undefined;
    const maxBytesOverride = planLimits?.maxUploadMb
      ? Math.min(planLimits.maxUploadMb, 50) * 1024 * 1024
      : undefined;

    if (purpose === "verification") {
      if (auth.user.role !== "JOURNALIST" || !auth.user.journalistProfile) {
        return NextResponse.json(
          { error: "Only journalists can upload verification documents", errorAr: "رفع مستندات التوثيق متاح للصحفيين فقط." },
          { status: 403 }
        );
      }

      const validDocType = (DOCUMENT_TYPES as readonly string[]).includes(documentType)
        ? documentType
        : "SYNDICATE_CARD";

      const saved = await saveUploadedFile({
        file,
        subFolder: "verification",
        maxBytesOverride: 15 * 1024 * 1024,
      });

      const doc = await prisma.verificationDocument.create({
        data: {
          journalistProfileId: auth.user.journalistProfile.id,
          documentType: validDocType,
          fileName: saved.fileName,
          originalName: saved.originalName,
          mimeType: saved.mimeType,
          fileSize: saved.fileSize,
          storagePath: saved.storagePath,
          status: "PENDING",
        },
      });

      // Move PENDING -> UNDER_REVIEW when proof uploaded (still NOT VERIFIED until admin approves!)
      if (auth.user.journalistProfile.verificationStatus === "PENDING") {
        await prisma.journalistProfile.update({
          where: { id: auth.user.journalistProfile.id },
          data: { verificationStatus: "UNDER_REVIEW" },
        });
      }

      await recordAuditLog({
        actorId: auth.user.id,
        action: "VERIFICATION_DOCUMENT_UPLOADED",
        entityType: "VERIFICATION_DOCUMENT",
        entityId: doc.id,
        req,
      });

      return NextResponse.json(
        {
          document: {
            id: doc.id,
            documentType: doc.documentType,
            originalName: doc.originalName,
            mimeType: doc.mimeType,
            fileSize: doc.fileSize,
            status: doc.status,
            downloadUrl: `/api/files/${doc.id}?type=verification`,
          },
        },
        { status: 201 }
      );
    }

    // Standard Attachment (story, message, or article)
    const subFolder =
      purpose === "message" ? "messages" : purpose === "article" ? "articles" : "stories";

    if (storyId) {
      const story = await prisma.storySubmission.findUnique({ where: { id: storyId } });
      if (
        !story ||
        (story.citizenId !== auth.user.id &&
          story.assignedJournalistId !== auth.user.id &&
          !["ADMIN", "MODERATOR"].includes(auth.user.role))
      ) {
        return NextResponse.json(
          { error: "Not authorized to attach files to this story", errorAr: "غير مصرح بإرفاق ملفات لهذه القصة." },
          { status: 403 }
        );
      }
    }

    const saved = await saveUploadedFile({
      file,
      subFolder,
      maxBytesOverride,
    });

    const isPrivate = purpose !== "article";

    const attachment = await prisma.attachment.create({
      data: {
        uploaderId: auth.user.id,
        storyId,
        fileName: saved.fileName,
        originalName: saved.originalName,
        mimeType: saved.mimeType,
        fileSize: saved.fileSize,
        storagePath: saved.storagePath,
        isPrivate,
        caption,
      },
    });

    return NextResponse.json(
      {
        attachment: {
          id: attachment.id,
          originalName: attachment.originalName,
          mimeType: attachment.mimeType,
          fileSize: attachment.fileSize,
          isPrivate: attachment.isPrivate,
          url: `/api/files/${attachment.id}`,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json(
      { error: msg, errorAr: `تعذر رفع الملف: ${msg}` },
      { status: 400 }
    );
  }
}
