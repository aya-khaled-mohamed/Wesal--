import dns from "dns";
import net from "net";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import { ALLOWED_UPLOAD_MIME_TYPES } from "./constants";

dns.setDefaultResultOrder("ipv4first");
net.setDefaultAutoSelectFamilyAttemptTimeout?.(5000);

export function getUploadRootDir(): string {
  const configured = process.env.UPLOAD_STORAGE_DIR || "./storage/uploads";
  return path.resolve(process.cwd(), configured);
}

export function getMaxUploadBytes(): number {
  const mb = Number(process.env.MAX_UPLOAD_SIZE_MB || "15");
  return (Number.isFinite(mb) && mb > 0 ? mb : 15) * 1024 * 1024;
}

export function getNeonStorageBucket(): string {
  return process.env.NEON_STORAGE_BUCKET || "uploads";
}

export function isNeonObjectStorageConfigured(): boolean {
  return Boolean(
    process.env.AWS_ENDPOINT_URL_S3 &&
      process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY
  );
}

let cachedFilesClient: { cacheKey: string; client: Files } | null = null;

function getNeonFilesClient(): Files {
  const bucket = getNeonStorageBucket();
  const endpoint = process.env.AWS_ENDPOINT_URL_S3 || "";
  const region = process.env.AWS_REGION || "us-east-2";
  const cacheKey = `${bucket}|${endpoint}|${region}`;

  if (!cachedFilesClient || cachedFilesClient.cacheKey !== cacheKey) {
    cachedFilesClient = {
      cacheKey,
      client: new Files({
        adapter: neon({
          bucket,
          endpoint,
          region,
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        }),
      }),
    };
  }
  return cachedFilesClient.client;
}

function normalizeStorageKey(relativeStoragePath: string): string {
  const posixPath = relativeStoragePath.replace(/\\/g, "/").replace(/^\/+/, "");
  const normalized = path.posix.normalize(posixPath);
  if (
    !normalized ||
    normalized === "." ||
    normalized.startsWith("..") ||
    normalized.includes("/../")
  ) {
    throw new Error("Invalid file storage path");
  }
  return normalized;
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
  const safeOriginal = path
    .basename(file.name || `upload${ext}`)
    .replace(/[^\w.\-\u0600-\u06FF ]+/g, "_");
  const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;

  // Relative object key stored in DB (never raw absolute system path or signed URL)
  const relativePath = path.posix.join(subFolder, uniqueName);
  const buffer = Buffer.from(await file.arrayBuffer());

  if (isNeonObjectStorageConfigured()) {
    const files = getNeonFilesClient();
    await files.upload(relativePath, buffer, { contentType: file.type });
  } else if (process.env.VERCEL === "1" || process.env.NODE_ENV === "production") {
    throw new Error(
      "Neon Object Storage is not configured (missing AWS_ENDPOINT_URL_S3 / AWS credentials)."
    );
  } else {
    const dir = path.join(getUploadRootDir(), subFolder);
    await fs.mkdir(dir, { recursive: true });
    const fullPath = path.join(dir, uniqueName);
    await fs.writeFile(fullPath, buffer);
  }

  return {
    fileName: uniqueName,
    originalName: safeOriginal.slice(0, 180),
    mimeType: file.type,
    fileSize: file.size,
    storagePath: relativePath,
  };
}

export async function readStoredFile(relativeStoragePath: string): Promise<Buffer> {
  const key = normalizeStorageKey(relativeStoragePath);

  if (isNeonObjectStorageConfigured()) {
    const files = getNeonFilesClient();
    const downloaded = await files.download(key);
    return Buffer.from(await downloaded.arrayBuffer());
  }

  const root = getUploadRootDir();
  const normalized = path.normalize(key).replace(/^(\.\.(\/|\\|$))+/, "");
  const fullPath = path.resolve(root, normalized);

  // Strict directory traversal guard
  if (!fullPath.startsWith(root)) {
    throw new Error("Invalid file storage path");
  }

  return fs.readFile(fullPath);
}

export async function getSignedFileUrl(
  relativeStoragePath: string,
  expiresInSeconds = 3600
): Promise<string> {
  const key = normalizeStorageKey(relativeStoragePath);
  if (!isNeonObjectStorageConfigured()) {
    throw new Error("Presigned URLs require Neon Object Storage configuration.");
  }
  const files = getNeonFilesClient();
  return files.url(key, { expiresIn: expiresInSeconds });
}

export async function deleteStoredFile(relativeStoragePath: string): Promise<void> {
  const key = normalizeStorageKey(relativeStoragePath);
  if (isNeonObjectStorageConfigured()) {
    const files = getNeonFilesClient();
    await files.delete(key);
    return;
  }

  const root = getUploadRootDir();
  const normalized = path.normalize(key).replace(/^(\.\.(\/|\\|$))+/, "");
  const fullPath = path.resolve(root, normalized);
  if (!fullPath.startsWith(root)) {
    throw new Error("Invalid file storage path");
  }
  await fs.unlink(fullPath).catch(() => {});
}
