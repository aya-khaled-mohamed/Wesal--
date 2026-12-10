import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireVerifiedJournalist } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireVerifiedJournalist();
  if (auth.error) return auth.error;

  const { id: storyId } = await context.params;
  const story = await prisma.storySubmission.findUnique({ where: { id: storyId } });
  if (!story || story.status !== "APPROVED_FOR_DISCOVERY") {
    return NextResponse.json({ error: "Story not available to save" }, { status: 404 });
  }

  const existing = await prisma.savedStory.findUnique({
    where: { journalistId_storyId: { journalistId: auth.user.id, storyId } },
  });

  if (existing) {
    await prisma.savedStory.delete({ where: { id: existing.id } });
    return NextResponse.json({ saved: false });
  }

  // Enforce plan saved-stories limit
  const maxSaved = Number(
    (auth.user.activeSubscription?.limits as { maxSavedStories?: number } | undefined)
      ?.maxSavedStories ?? 15
  );
  const currentSavedCount = await prisma.savedStory.count({
    where: { journalistId: auth.user.id },
  });
  if (currentSavedCount >= maxSaved) {
    return NextResponse.json(
      {
        error: `Saved story limit (${maxSaved}) reached on current plan`,
        errorAr: `وصلت للحد الأقصى للقصص المحفوظة (${maxSaved}) في باقتك الحالية.`,
      },
      { status: 403 }
    );
  }

  await prisma.savedStory.create({
    data: { journalistId: auth.user.id, storyId },
  });

  return NextResponse.json({ saved: true }, { status: 201 });
}
