import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { prisma } from "./db";

// ---------------------------------------------------------------------------
// Password & Token Hashing
// ---------------------------------------------------------------------------
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function generateRandomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

// ---------------------------------------------------------------------------
// Sliding-Window In-Memory Rate Limiter (Server-Side Protection)
// ---------------------------------------------------------------------------
interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const existing = rateBuckets.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    rateBuckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: limit - 1, resetAt };
  }

  if (existing.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: limit - existing.count,
    resetAt: existing.resetAt,
  };
}

export function getClientIp(req?: NextRequest | Request): string {
  if (!req) return "unknown";
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "127.0.0.1";
}

// ---------------------------------------------------------------------------
// Input Sanitization (XSS & URL Safety)
// ---------------------------------------------------------------------------
export function sanitizePlainText(input: string, maxLen = 10000): string {
  return input
    .replace(/<[^>]*>?/gm, "")
    .replace(/\u0000/g, "")
    .trim()
    .slice(0, maxLen);
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Identifiers: Tracking Codes, Invoices, Slugs
// ---------------------------------------------------------------------------
export function generateTrackingCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(100000, 999999);
  return `WSL-QNA-${year}-${suffix}`;
}

export function generateInvoiceNumber(): string {
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(
    now.getDate()
  ).padStart(2, "0")}`;
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `INV-WSL-${ymd}-${rand}`;
}

export function createArticleSlug(title: string): string {
  const ascii = title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
  const rand = crypto.randomBytes(3).toString("hex");
  return ascii ? `${ascii}-${rand}` : `wesal-story-${rand}`;
}

// ---------------------------------------------------------------------------
// Audit Logging & Notifications
// ---------------------------------------------------------------------------
export async function recordAuditLog(params: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  req?: NextRequest | Request;
  details?: Record<string, unknown>;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        ipAddress: getClientIp(params.req),
        userAgent: params.req?.headers.get("user-agent")?.slice(0, 250) ?? null,
        detailsJson: JSON.stringify(params.details ?? {}),
      },
    });
  } catch (err) {
    console.error("Failed to record audit log:", err);
  }
}

export async function createNotification(params: {
  userId: string;
  type: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  linkUrl?: string;
}) {
  try {
    return await prisma.notification.create({
      data: {
        userId: params.userId,
        type: params.type,
        titleAr: params.titleAr,
        titleEn: params.titleEn,
        bodyAr: params.bodyAr,
        bodyEn: params.bodyEn,
        linkUrl: params.linkUrl ?? null,
      },
    });
  } catch (err) {
    console.error("Failed to create notification:", err);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Privacy Sanitizer — NEVER leak private citizen info publicly!
// ---------------------------------------------------------------------------
export function buildSafePublicSummary(
  publicSummary: string | null | undefined,
  detailedDescription: string
): string {
  if (publicSummary && publicSummary.trim().length > 10) {
    return publicSummary.trim();
  }
  const clean = sanitizePlainText(detailedDescription, 280);
  // Strip phone numbers and emails from auto-derived summary
  return clean
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[محجوب للخصوصية]")
    .replace(/(\+?20|0)?1[0125][0-9]{8}/g, "[محجوب للخصوصية]");
}
