import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { prisma } from "./db";
import { generateRandomToken, getClientIp, sha256 } from "./security";
import type { UserRole } from "./constants";

export const SESSION_COOKIE_NAME = "wesal_session";
const SESSION_DURATION_DAYS = 14;

export type AuthenticatedUser = {
  id: string;
  email: string;
  phone: string | null;
  fullName: string;
  avatarUrl: string | null;
  role: UserRole;
  status: string;
  preferredLocale: string;
  emailVerifiedAt: Date | null;
  citizenProfile: {
    id: string;
    areaId: string | null;
    village: string | null;
    allowJournalistContactDefault: boolean;
    confidentialityDefault: boolean;
  } | null;
  journalistProfile: {
    id: string;
    mediaOrganization: string;
    professionalTitle: string;
    syndicateNumber: string | null;
    verificationStatus: string;
    isAvailable: boolean;
    maxActiveInvestigations: number;
    showPublicContact: boolean;
  } | null;
  activeSubscription: {
    id: string;
    status: string;
    planCode: string;
    planNameAr: string;
    planNameEn: string;
    tier: string;
    limits: Record<string, unknown>;
  } | null;
};

export async function createSession(userId: string, req?: NextRequest | Request) {
  const rawToken = generateRandomToken(32);
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      ipAddress: getClientIp(req),
      userAgent: req?.headers.get("user-agent")?.slice(0, 250) ?? null,
      expiresAt,
    },
  });

  await prisma.user.update({
    where: { id: userId },
    data: { lastLoginAt: new Date() },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    expires: expiresAt,
  });

  return { rawToken, expiresAt };
}

export async function destroySession() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = sha256(rawToken);
    await prisma.session.deleteMany({ where: { tokenHash } }).catch(() => {});
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = sha256(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          citizenProfile: true,
          journalistProfile: true,
          subscriptions: {
            where: { status: "ACTIVE" },
            include: { plan: true },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      },
    },
  });

  if (!session || session.expiresAt < new Date()) {
    if (session) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    }
    return null;
  }

  const u = session.user;
  if (u.status !== "ACTIVE") {
    return null;
  }

  const activeSub = u.subscriptions[0] ?? null;
  let parsedLimits: Record<string, unknown> = {};
  if (activeSub?.plan.limitsJson) {
    try {
      parsedLimits = JSON.parse(activeSub.plan.limitsJson);
    } catch {
      parsedLimits = {};
    }
  }

  return {
    id: u.id,
    email: u.email,
    phone: u.phone,
    fullName: u.fullName,
    avatarUrl: u.avatarUrl,
    role: u.role as UserRole,
    status: u.status,
    preferredLocale: u.preferredLocale,
    emailVerifiedAt: u.emailVerifiedAt,
    citizenProfile: u.citizenProfile
      ? {
          id: u.citizenProfile.id,
          areaId: u.citizenProfile.areaId,
          village: u.citizenProfile.village,
          allowJournalistContactDefault: u.citizenProfile.allowJournalistContactDefault,
          confidentialityDefault: u.citizenProfile.confidentialityDefault,
        }
      : null,
    journalistProfile: u.journalistProfile
      ? {
          id: u.journalistProfile.id,
          mediaOrganization: u.journalistProfile.mediaOrganization,
          professionalTitle: u.journalistProfile.professionalTitle,
          syndicateNumber: u.journalistProfile.syndicateNumber,
          verificationStatus: u.journalistProfile.verificationStatus,
          isAvailable: u.journalistProfile.isAvailable,
          maxActiveInvestigations: u.journalistProfile.maxActiveInvestigations,
          showPublicContact: u.journalistProfile.showPublicContact,
        }
      : null,
    activeSubscription: activeSub
      ? {
          id: activeSub.id,
          status: activeSub.status,
          planCode: activeSub.plan.code,
          planNameAr: activeSub.plan.nameAr,
          planNameEn: activeSub.plan.nameEn,
          tier: activeSub.plan.tier,
          limits: parsedLimits,
        }
      : null,
  };
}

export async function requireAuth(): Promise<
  { user: AuthenticatedUser; error: null } | { user: null; error: Response }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      error: Response.json(
        { error: "Authentication required", errorAr: "يرجى تسجيل الدخول أولاً" },
        { status: 401 }
      ),
    };
  }
  return { user, error: null };
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<{ user: AuthenticatedUser; error: null } | { user: null; error: Response }> {
  const auth = await requireAuth();
  if (auth.error) return auth;
  if (!allowedRoles.includes(auth.user.role)) {
    return {
      user: null,
      error: Response.json(
        { error: "Insufficient permissions", errorAr: "ليس لديك صلاحية للوصول إلى هذا الإجراء" },
        { status: 403 }
      ),
    };
  }
  return auth;
}

export async function requireVerifiedJournalist(): Promise<
  { user: AuthenticatedUser; error: null } | { user: null; error: Response }
> {
  const auth = await requireRole(["JOURNALIST"]);
  if (auth.error) return auth;
  if (
    !auth.user.journalistProfile ||
    auth.user.journalistProfile.verificationStatus !== "VERIFIED"
  ) {
    return {
      user: null,
      error: Response.json(
        {
          error: "Only admin-verified WESAL journalists can access this feature.",
          errorAr: "هذه الميزة متاحة فقط للصحفيين الموثقين من قِبل إدارة وِصال.",
          verificationStatus: auth.user.journalistProfile?.verificationStatus ?? "PENDING",
        },
        { status: 403 }
      ),
    };
  }
  return auth;
}
