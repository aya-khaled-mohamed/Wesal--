import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { ALLOWED_UPLOAD_MIME_TYPES } from "./constants";

export function getUploadRootDir(): string {
  const configured = process.env.UPLOAD_STORAGE_DIR || "./storage/uploads";
  return path.resolve(process.cwd(), configured);
}

export function getMaxUploadBytes(): number {
  const mb = Number(process.env.MAX_UPLOAD_SIZE_MB || "15");
  return (Number.isFinite(mb) && mb > 0 ? mb : 15) * 1024 * 1024;
}

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "application/pdf": ".pdf",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "text/plain": ".txt",
};

export async function saveUploadedFile(params: {
  file: File;
  subFolder: "stories" | "verification" | "messages" | "articles";
  maxBytesOverride?: number;
}) {
  const { file, subFolder, maxBytesOverride } = params;

  if (!ALLOWED_UPLOAD_MIME_TYPES.has(file.type)) {
    throw new Error(`Unsupported file type: ${file.type || "unknown"}`);
  }

  const maxBytes = maxBytesOverride ?? getMaxUploadBytes();
  if (file.size <= 0 || file.size > maxBytes) {
    throw new Error(
      `File size exceeds limit (${Math.round(maxBytes / (1024 * 1024))} MB maximum)`
    );
  }

  const ext = MIME_TO_EXT[file.type] ?? ".bin";
  const safeOriginal = path.basename(file.name || `upload${ext}`).replace(/[^\w.\-\u0600-\u06FF ]+/g, "_");
  const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;

  const dir = path.join(getUploadRootDir(), subFolder);
  await fs.mkdir(dir, { recursive: true });

  const fullPath = path.join(dir, uniqueName);
  const arrayBuffer = await file.arrayBuffer();
  await fs.writeFile(fullPath, Buffer.from(arrayBuffer));

  // Relative storage path stored in DB (never raw absolute system path)
  const relativePath = path.posix.join(subFolder, uniqueName);

  return {
    fileName: uniqueName,
    originalName: safeOriginal.slice(0, 180),
    mimeType: file.type,
    fileSize: file.size,
    storagePath: relativePath,
  };
}

export async function readStoredFile(relativeStoragePath: string): Promise<Buffer> {
  const root = getUploadRootDir();
  const normalized = path.normalize(relativeStoragePath).replace(/^(\.\.(\/|\\|$))+/, "");
  const fullPath = path.resolve(root, normalized);

  // Strict directory traversal guard
  if (!fullPath.startsWith(root)) {
    throw new Error("Invalid file storage path");
  }

  return fs.readFile(fullPath);
}
