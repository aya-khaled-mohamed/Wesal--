import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const auth = await requireRole(["ADMIN", "MODERATOR"]);
  if (auth.error) return auth.error;

  try {
    const [
      users,
      journalists,
      stories,
      categories,
      matches,
      contactRequests,
      articles,
      plans,
      payments,
      reports,
      inquiries,
      settings,
      auditLogs,
      areas,
    ] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
          status: true,
          emailVerifiedAt: true,
          lastLoginAt: true,
          createdAt: true,
          citizenProfile: { include: { area: true } },
          journalistProfile: { select: { id: true, verificationStatus: true, mediaOrganization: true } },
          _count: { select: { citizenStories: true, publishedArticles: true } },
        },
        take: 150,
      }),
      prisma.journalistProfile.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, fullName: true, email: true, phone: true, status: true, createdAt: true } },
          verificationDocuments: true,
          interests: { include: { category: true, area: true } },
        },
      }),
      prisma.storySubmission.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          category: true,
          area: true,
          citizen: { select: { id: true, fullName: true, email: true } },
          assignedJournalist: { select: { id: true, fullName: true } },
          matches: {
            orderBy: { score: "desc" },
            include: {
              journalistProfile: {
                include: { user: { select: { id: true, fullName: true } } },
              },
            },
          },
          attachments: { select: { id: true, originalName: true, mimeType: true } },
        },
        take: 150,
      }),
      prisma.storyCategory.findMany({
        orderBy: { sortOrder: "asc" },
        include: { _count: { select: { stories: true, publishedArticles: true } } },
      }),
      prisma.storyMatch.findMany({
        orderBy: { score: "desc" },
        take: 80,
        include: {
          story: { select: { id: true, trackingCode: true, title: true, status: true, area: true, category: true } },
          journalistProfile: {
            include: { user: { select: { id: true, fullName: true } } },
          },
        },
      }),
      prisma.contactRequest.findMany({
        orderBy: { createdAt: "desc" },
        take: 80,
        include: {
          story: { select: { id: true, trackingCode: true, title: true } },
          journalist: { select: { id: true, fullName: true } },
          citizen: { select: { id: true, fullName: true } },
        },
      }),
      prisma.publishedArticle.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          category: true,
          area: true,
          journalist: { select: { id: true, fullName: true } },
          story: { select: { trackingCode: true } },
        },
        take: 100,
      }),
      prisma.subscriptionPlan.findMany({
        orderBy: { sortOrder: "asc" },
        include: { _count: { select: { subscriptions: { where: { status: "ACTIVE" } } } } },
      }),
      prisma.payment.findMany({
        orderBy: { createdAt: "desc" },
        include: { user: { select: { id: true, fullName: true, email: true } } },
        take: 100,
      }),
      prisma.report.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          reporter: { select: { id: true, fullName: true, email: true } },
          resolvedBy: { select: { id: true, fullName: true } },
        },
        take: 100,
      }),
      prisma.contactInquiry.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.platformSetting.findMany({ orderBy: { key: "asc" } }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        include: { actor: { select: { id: true, fullName: true, role: true } } },
        take: 120,
      }),
      prisma.geographicArea.findMany({
        where: { type: "CENTER" },
        orderBy: { nameAr: "asc" },
        include: { _count: { select: { stories: true, publishedArticles: true } } },
      }),
    ]);

    const kpis = {
      totalUsers: users.length,
      totalCitizens: users.filter((u) => u.role === "CITIZEN").length,
      verifiedJournalists: journalists.filter((j) => j.verificationStatus === "VERIFIED").length,
      pendingVerifications: journalists.filter((j) =>
        ["PENDING", "UNDER_REVIEW"].includes(j.verificationStatus)
      ).length,
      storiesPendingReview: stories.filter((s) =>
        ["SUBMITTED", "UNDER_REVIEW", "NEEDS_INFO"].includes(s.status)
      ).length,
      storiesWaitingDiscovery: stories.filter((s) => s.status === "APPROVED_FOR_DISCOVERY").length,
      activeInvestigations: stories.filter((s) =>
        ["ASSIGNED", "IN_INVESTIGATION"].includes(s.status)
      ).length,
      publishedArticles: articles.filter((a) => a.status === "PUBLISHED").length,
      openReports: reports.filter((r) => ["OPEN", "UNDER_REVIEW"].includes(r.status)).length,
      newInquiries: inquiries.filter((i) => i.status === "NEW").length,
      totalRevenueEgp: payments
        .filter((p) => p.status === "PAID")
        .reduce((acc, p) => acc + p.amountEgp, 0),
    };

    return NextResponse.json({
      kpis,
      users,
      journalists,
      stories,
      categories,
      matches,
      contactRequests,
      articles,
      plans,
      payments,
      reports,
      inquiries,
      settings,
      auditLogs,
      areas,
    });
  } catch (err) {
    console.error("GET /api/admin/overview error:", err);
    return NextResponse.json({ error: "Failed to load admin overview" }, { status: 500 });
  }
}
