import { prisma } from "./db";
import { createNotification } from "./security";

export interface MatchReason {
  code: string;
  weight: number;
  ar: string;
  en: string;
}

function normalizeArabic(text: string): string {
  return text
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[\u064B-\u065F]/g, "") // strip diacritics
    .trim();
}

/**
 * Intelligent Story Matching Engine for WESAL | وِصال
 *
 * Matches an approved Qena story against all ADMIN-VERIFIED active journalists
 * using transparent, auditable scoring rules:
 *  - Category Specialty Match: up to 40 pts
 *  - Qena District Coverage Match: up to 30 pts
 *  - Village / Locality Match: up to 8 pts
 *  - Keyword Relevance Overlap: up to 15 pts
 *  - Journalist Availability & Workload Capacity: up to 10 pts
 *  - Editorial Priority Boost (if category or district matched): up to 5 pts
 *
 * Strictly NEVER exposes citizen private contact info or confidential identity.
 */
export async function computeMatchesForStory(
  storyId: string,
  options?: { notifyTopMatches?: boolean }
) {
  const story = await prisma.storySubmission.findUnique({
    where: { id: storyId },
    include: {
      category: true,
      area: true,
    },
  });

  if (!story) return [];

  // Only match stories eligible for discovery or assignment
  const eligibleStatuses = ["APPROVED_FOR_DISCOVERY", "ASSIGNED", "IN_INVESTIGATION"];
  if (!eligibleStatuses.includes(story.status)) return [];

  // Query verified & active journalists only
  const journalists = await prisma.journalistProfile.findMany({
    where: {
      verificationStatus: "VERIFIED",
      user: { status: "ACTIVE" },
    },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          assignedStories: {
            where: { status: { in: ["ASSIGNED", "IN_INVESTIGATION"] } },
            select: { id: true },
          },
        },
      },
      interests: {
        include: {
          category: true,
          area: true,
        },
      },
    },
  });

  const searchableStoryText = normalizeArabic(
    `${story.title} ${story.publicSummary ?? ""} ${story.detailedDescription} ${story.village ?? ""}`
  );

  const results: Array<{
    journalistProfileId: string;
    journalistUserId: string;
    score: number;
    reasons: MatchReason[];
  }> = [];

  for (const jp of journalists) {
    let score = 0;
    const reasons: MatchReason[] = [];

    // 1. Category Match (+40)
    const categoryMatch = jp.interests.some((i) => i.categoryId === story.categoryId);
    if (categoryMatch) {
      score += 40;
      reasons.push({
        code: "CATEGORY_MATCH",
        weight: 40,
        ar: `تطابق مباشر مع تخصص ${story.category.nameAr}`,
        en: `Direct match with ${story.category.nameEn} specialty`,
      });
    }

    // 2. Qena District Match (+30)
    const areaMatch = jp.interests.some((i) => i.areaId === story.areaId);
    if (areaMatch) {
      score += 30;
      reasons.push({
        code: "DISTRICT_MATCH",
        weight: 30,
        ar: `ضمن نطاق التغطية الجغرافية (${story.area.nameAr})`,
        en: `Within geographic coverage (${story.area.nameEn})`,
      });
    }

    // 3. Village / Bio Locality Match (+8)
    if (story.village && jp.bio) {
      const normVillage = normalizeArabic(story.village);
      if (normVillage.length >= 3 && normalizeArabic(jp.bio).includes(normVillage)) {
        score += 8;
        reasons.push({
          code: "VILLAGE_MATCH",
          weight: 8,
          ar: `خبرة ميدانية سابقة بنطاق ${story.village}`,
          en: `Prior field familiarity with ${story.village}`,
        });
      }
    }

    // 4. Keyword Overlap (+up to 15)
    const allKeywords = jp.interests
      .map((i) => i.keywords ?? "")
      .join(",")
      .split(/[,،\n]+/)
      .map((k) => k.trim())
      .filter((k) => k.length >= 2);

    const matchedKeywords: string[] = [];
    for (const kw of allKeywords) {
      if (searchableStoryText.includes(normalizeArabic(kw))) {
        if (!matchedKeywords.includes(kw)) {
          matchedKeywords.push(kw);
        }
      }
    }

    if (matchedKeywords.length > 0) {
      const kwWeight = Math.min(15, matchedKeywords.length * 5);
      score += kwWeight;
      const preview = matchedKeywords.slice(0, 3).join("، ");
      reasons.push({
        code: "KEYWORD_MATCH",
        weight: kwWeight,
        ar: `تطابق كلمات مفتاحية: ${preview}`,
        en: `Keyword overlap: ${preview}`,
      });
    }

    // 5. Availability & Workload Capacity (+10)
    const activeCount = jp.user.assignedStories.length;
    if (jp.isAvailable && activeCount < jp.maxActiveInvestigations) {
      score += 10;
      reasons.push({
        code: "AVAILABILITY",
        weight: 10,
        ar: `متاح لاستقبال تحقيقات جديدة (${activeCount}/${jp.maxActiveInvestigations} جارية)`,
        en: `Available for new investigations (${activeCount}/${jp.maxActiveInvestigations} active)`,
      });
    }

    // 6. Editorial Priority Boost (only when substantively relevant)
    if ((categoryMatch || areaMatch) && (story.priority === "URGENT" || story.priority === "HIGH")) {
      score += 5;
      reasons.push({
        code: "PRIORITY_RELEVANCE",
        weight: 5,
        ar: "قصة ذات أولوية مجتمعية عالية في نطاق اهتمامك",
        en: "High-priority public-interest story in your beat",
      });
    }

    const finalScore = Math.min(100, score);

    // Only persist meaningful recommendations (>= 25)
    if (finalScore >= 25) {
      const existing = await prisma.storyMatch.findUnique({
        where: {
          storyId_journalistProfileId: {
            storyId: story.id,
            journalistProfileId: jp.id,
          },
        },
      });

      if (!existing) {
        await prisma.storyMatch.create({
          data: {
            storyId: story.id,
            journalistProfileId: jp.id,
            score: finalScore,
            reasonsJson: JSON.stringify(reasons),
            status: "RECOMMENDED",
          },
        });

        if (options?.notifyTopMatches && finalScore >= 55) {
          await createNotification({
            userId: jp.user.id,
            type: "NEW_MATCH",
            titleAr: `ترشيح قصة جديدة مناسبة لك (${finalScore}%)`,
            titleEn: `New Story Match Recommended (${finalScore}%)`,
            bodyAr: `قصة في تصنيف «${story.category.nameAr}» من ${story.area.nameAr} تطابق اهتماماتك الصحفية.`,
            bodyEn: `A story in "${story.category.nameEn}" from ${story.area.nameEn} matches your beats.`,
            linkUrl: `/waiting-stories/${story.id}`,
          });
        }
      } else if (!existing.isOverriddenByAdmin) {
        await prisma.storyMatch.update({
          where: { id: existing.id },
          data: {
            score: finalScore,
            reasonsJson: JSON.stringify(reasons),
          },
        });
      }

      results.push({
        journalistProfileId: jp.id,
        journalistUserId: jp.user.id,
        score: finalScore,
        reasons,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

export async function recalculateAllDiscoverableMatches() {
  const stories = await prisma.storySubmission.findMany({
    where: { status: "APPROVED_FOR_DISCOVERY" },
    select: { id: true },
  });
  let totalMatches = 0;
  for (const s of stories) {
    const res = await computeMatchesForStory(s.id, { notifyTopMatches: false });
    totalMatches += res.length;
  }
  return { storiesProcessed: stories.length, totalMatches };
}
