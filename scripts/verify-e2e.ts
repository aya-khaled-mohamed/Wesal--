/**
 * WESAL | وِصال — Automated Full-Stack End-to-End Verification Suite
 * Tests registration, RBAC, journalist verification gate, privacy sanitization,
 * story submission, admin moderation, intelligent matching, contact requests,
 * messaging, WESAL-only publishing, honest payment checkout, and public routes.
 */

const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:3000";

class CookieClient {
  private cookieHeader = "";

  async req(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    if (this.cookieHeader) {
      headers.set("cookie", this.cookieHeader);
    }
    const res = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers,
      redirect: "manual",
    });

    const setCookies = res.headers.getSetCookie?.() ?? [];
    for (const sc of setCookies) {
      const pair = sc.split(";")[0];
      if (pair.startsWith("wesal_session=")) {
        const val = pair.slice("wesal_session=".length);
        this.cookieHeader = val ? pair : "";
      }
    }

    const contentType = res.headers.get("content-type") || "";
    const body = contentType.includes("application/json")
      ? await res.json().catch(() => null)
      : await res.text();
    return { status: res.status, body, headers: res.headers };
  }
}

function assert(cond: unknown, msg: string) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
  console.log(`  ✓ ${msg}`);
}

async function run() {
  console.log(`\nRunning WESAL | وِصال E2E Verification against ${BASE_URL}\n`);
  const ts = Date.now();

  // 1. Public Routes & SEO Health Check
  console.log("1. Checking all public pages & SEO routes...");
  const publicRoutes = [
    "/",
    "/how-it-works",
    "/submit-story",
    "/journalists/register",
    "/stories",
    "/waiting-stories",
    "/journalists",
    "/subscriptions",
    "/about",
    "/contact",
    "/privacy",
    "/terms",
    "/auth/login",
    "/auth/register",
    "/sitemap.xml",
    "/robots.txt",
  ];
  const anon = new CookieClient();
  for (const route of publicRoutes) {
    const res = await anon.req(route);
    assert(res.status === 200, `GET ${route} returned 200`);
  }

  // 2. Metadata & Qena Geographical System
  console.log("\n2. Verifying Qena metadata & live stats...");
  const metaRes = await anon.req("/api/meta");
  assert(metaRes.status === 200, "GET /api/meta returned 200");
  assert(metaRes.body.categories.length >= 11, "At least 11 story categories seeded");
  assert(metaRes.body.areas.length === 9, "All 9 official Qena Governorate centers seeded");
  assert(metaRes.body.stats.publishedInvestigations >= 4, "Live DB published investigations count verified");

  const healthCat = metaRes.body.categories.find((c: { slug: string }) => c.slug === "health");
  const naqadaArea = metaRes.body.areas.find((a: { slug: string }) => a.slug === "naqada");
  assert(healthCat && naqadaArea, "Health category & Naqada district found");

  // 3. Citizen Registration & Privacy Protection
  console.log("\n3. Testing Citizen registration & RBAC...");
  const citizen = new CookieClient();
  const citizenEmail = `e2e.citizen.${ts}@wesal-test.eg`;
  const regCitizen = await citizen.req("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      role: "CITIZEN",
      fullName: "مواطن اختبار قنائي",
      email: citizenEmail,
      phone: `011${String(ts).slice(-8)}`,
      password: "Password@2026",
      areaId: naqadaArea.id,
      village: "طوخ",
    }),
  });
  assert(regCitizen.status === 201, "Citizen registered successfully (201)");

  // Citizen must be blocked from Admin API
  const citizenAdminAttempt = await citizen.req("/api/admin/overview");
  assert(citizenAdminAttempt.status === 403, "Citizen blocked from Admin API (403)");

  // 4. Journalist Registration & Strict Verification Gate
  console.log("\n4. Testing Journalist registration & verification gate...");
  const journalist = new CookieClient();
  const journalistEmail = `e2e.journalist.${ts}@wesal-test.eg`;
  const regJour = await journalist.req("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      role: "JOURNALIST",
      fullName: "أ. صحفي اختبار نقادة",
      email: journalistEmail,
      phone: `010${String(ts).slice(-8)}`,
      password: "Password@2026",
      mediaOrganization: "صحيفة قنا المحلية",
      professionalTitle: "محرر الشؤون الصحية",
      syndicateNumber: `JS-TEST-${ts}`,
      specialtyCategoryIds: [healthCat.id],
      coverageAreaIds: [naqadaArea.id],
      keywords: "مستشفى، طوارئ، نقادة، تأمين",
    }),
  });
  assert(regJour.status === 201, "Journalist registered successfully (201)");
  assert(regJour.body.user.verificationStatus === "PENDING", "New journalist starts as PENDING (never auto-verified)");

  // Pending journalist MUST be blocked from journalist-only dashboard leads
  const blockedJourLeads = await journalist.req("/api/stories?scope=journalist");
  assert(blockedJourLeads.status === 403, "Unverified journalist blocked from journalist-only API (403)");

  // 5. Citizen Story Submission (Draft -> Submitted) & Privacy Check
  console.log("\n5. Testing Citizen story submission & privacy leak protection...");
  const draftRes = await citizen.req("/api/stories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: "حاجة وحدة صحية بقرية طوخ بنقادة لتجهيزات طوارئ مسائية",
      categoryId: healthCat.id,
      areaId: naqadaArea.id,
      village: "طوخ",
      relatedLocation: "منزل المواطن الخاص رقم 44 — شارع خاص جداً",
      detailedDescription:
        "يعاني أهالي قرية طوخ بمركز نقادة من إغلاق وحدة الطوارئ مبكراً مما يضطر الأسر للسفر ليلاً لمدينة قنا لتلقي الإسعافات الأولية.",
      allowJournalistContact: true,
      requestConfidentiality: true,
      agreedPrivacy: true,
      confirmedAccuracy: true,
      isDraft: true,
    }),
  });
  assert(draftRes.status === 201 && draftRes.body.story.status === "DRAFT", "Story saved as DRAFT with tracking code");
  const storyId = draftRes.body.story.id;
  assert(
    String(draftRes.body.story.trackingCode).startsWith("WSL-QNA-"),
    `Unique tracking code generated (${draftRes.body.story.trackingCode})`
  );

  // Submit draft
  const submitRes = await citizen.req(`/api/stories/${storyId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "SUBMIT" }),
  });
  assert(submitRes.status === 200 && submitRes.body.story.status === "SUBMITTED", "Draft submitted for moderation");

  // 6. Admin Login, Journalist Verification & Story Moderation + Intelligent Matching
  console.log("\n6. Testing Admin verification, story moderation & intelligent matching...");
  const admin = new CookieClient();
  const adminLogin = await admin.req("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "admin@wesal-qena.eg", password: "Admin@Wesal2026" }),
  });
  assert(adminLogin.status === 200, "Admin login succeeded");

  const overview = await admin.req("/api/admin/overview");
  assert(overview.status === 200, "Admin loaded 16-module overview");

  const newJourProfile = overview.body.journalists.find(
    (j: { user: { email: string } }) => j.user.email === journalistEmail
  );
  assert(Boolean(newJourProfile), "Pending journalist visible in Admin Verification Queue");

  const approveJour = await admin.req(`/api/admin/journalists/${newJourProfile.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ verificationStatus: "VERIFIED", verificationNotes: "تم فحص الكارنيه واعتماده." }),
  });
  assert(approveJour.status === 200 && approveJour.body.profile.verificationStatus === "VERIFIED", "Admin verified journalist");

  // Admin approves story -> automatically computes Intelligent Story Matches!
  const approveStory = await admin.req(`/api/admin/stories/${storyId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      status: "APPROVED_FOR_DISCOVERY",
      priority: "HIGH",
      publicSummary: "مناشدة من أهالي إحدى قرى نقادة لتمديد ساعات عمل وحدة الطوارئ الصحية.",
    }),
  });
  assert(approveStory.status === 200, "Admin approved story for journalist discovery");
  assert(approveStory.body.matchesCount >= 1, `Intelligent Matching Engine computed ${approveStory.body.matchesCount} matches`);

  // Verify public waiting stories NEVER leak citizen email, phone, or private relatedLocation!
  const publicWaiting = await anon.req("/api/stories?scope=waiting");
  const waitingText = JSON.stringify(publicWaiting.body);
  assert(!waitingText.includes(citizenEmail), "Public waiting stories API does NOT leak citizen email");
  assert(!waitingText.includes("منزل المواطن الخاص رقم 44"), "Public waiting stories API does NOT leak private location");

  // 7. Verified Journalist Inspects Match, Saves Story & Sends Contact Request
  console.log("\n7. Testing Verified Journalist matching, contact request & messaging...");
  const jourDash = await journalist.req("/api/stories?scope=journalist");
  assert(jourDash.status === 200, "Verified journalist now accesses journalist dashboard (200)");
  const myMatch = jourDash.body.recommendedMatches.find(
    (m: { story: { id: string } }) => m.story.id === storyId
  );
  assert(Boolean(myMatch) && myMatch.score >= 70, `Smart match found for new journalist (score: ${myMatch?.score}%)`);

  const saveRes = await journalist.req(`/api/stories/${storyId}/save`, { method: "POST" });
  assert(saveRes.status === 201 && saveRes.body.saved === true, "Verified journalist saved story");

  const crRes = await journalist.req("/api/contact-requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      storyId,
      message: "تحياتي، أنا صحفي موثق في ملف الصحة بنقادة وأود التحقيق في هذه القضية بسرية تامة.",
    }),
  });
  assert(crRes.status === 201, "Verified journalist sent contact request");

  // Citizen accepts contact request -> automatically opens secure Conversation!
  const acceptRes = await citizen.req(`/api/contact-requests/${crRes.body.contactRequest.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "ACCEPTED", responseNote: "أهلاً بك، يسعدني التعاون معك." }),
  });
  assert(acceptRes.status === 200 && acceptRes.body.conversation?.id, "Citizen accepted request and conversation opened");
  const convId = acceptRes.body.conversation.id;

  // Exchange secure messages + appointment
  const msgRes = await journalist.req(`/api/conversations/${convId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content: "هل يناسبكم اجتماع قصير غداً في مركز نقادة؟",
      messageType: "APPOINTMENT",
      appointmentAt: new Date(Date.now() + 86400000).toISOString(),
      appointmentLocation: "مدخل قرية طوخ — نقادة",
    }),
  });
  assert(msgRes.status === 201, "Appointment message sent in internal messaging center");

  // 8. Investigation & Publishing (WESAL Workflow Only)
  console.log("\n8. Testing field investigation & WESAL-only article publication...");
  const startInv = await journalist.req(`/api/stories/${storyId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "START_INVESTIGATION" }),
  });
  assert(startInv.status === 200 && startInv.body.story.status === "IN_INVESTIGATION", "Story moved to IN_INVESTIGATION");

  const pubRes = await journalist.req("/api/articles", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      storyId,
      title: `تحقيق ميداني: تطوير خدمات الطوارئ الصحية بمركز نقادة (${ts})`,
      subtitle: "جولة ميدانية بعد مناشدات الأهالي عبر منصة وِصال",
      summary: "تقرير ميداني يوثق احتياجات وحدة الطوارئ الصحية بقرى نقادة واستجابة مديرية الصحة بقنا.",
      content:
        "بدأت هذه القصة بمناشدة موثقة عبر منصة وِصال من أهالي مركز نقادة حول ضرورة تعزيز النوبتجيات المسائية في الوحدة الصحية. وبعد جولة ميدانية والتواصل مع المسؤولين، أكدت المديرية إدراج الوحدة ضمن خطة دعم الطوارئ وتوفير مستلزمات الإسعاف الأولي على مدار الساعة.",
      featuredImageUrl: "/images/story-hospital.jpg",
      status: "PUBLISHED",
    }),
  });
  assert(pubRes.status === 201 && pubRes.body.article.slug, "Verified journalist published investigation on WESAL");

  const artDetail = await anon.req(`/api/articles/${pubRes.body.article.slug}`);
  assert(artDetail.status === 200 && artDetail.body.article.title.includes("نقادة"), "Published article accessible publicly");

  // 9. Subscriptions & Honest Egyptian Payment Flow (No Fake Paid Status!)
  console.log("\n9. Testing subscriptions & honest Paymob checkout...");
  const checkoutRes = await citizen.req("/api/subscriptions/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ planCode: "CITIZEN_ADVANCED", provider: "PAYMOB" }),
  });
  assert(checkoutRes.status === 201, "Paid checkout order recorded cleanly");
  assert(
    checkoutRes.body.activated === false && checkoutRes.body.payment.status === "PENDING_CONFIGURATION",
    "Unconfigured Paymob does NOT fabricate a PAID payment"
  );

  // 10. Contact Form, Report Form & Account Data Export
  console.log("\n10. Testing Contact form, Reports & GDPR JSON Data Export...");
  const contactRes = await anon.req("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: "زائر من قنا",
      email: "visitor@qena.eg",
      category: "GENERAL",
      subject: "استفسار حول منصة وِصال",
      message: "أود معرفة المزيد عن شروط انضمام المبادرات الشبابية في قنا.",
    }),
  });
  assert(contactRes.status === 201, "Contact inquiry persisted to database");

  const exportRes = await citizen.req("/api/account/export");
  assert(exportRes.status === 200 && exportRes.body.account.email === citizenEmail, "Account JSON data export works");

  // 11. Neon Object Storage Private Uploads & RBAC Access Verification
  console.log("\n11. Testing Object Storage uploads, private streaming & RBAC...");
  const evidenceText = `WESAL E2E Evidence Payload (${ts})`;
  const storyUploadForm = new FormData();
  storyUploadForm.append("file", new Blob([evidenceText], { type: "text/plain" }), `evidence-${ts}.txt`);
  storyUploadForm.append("purpose", "story");
  storyUploadForm.append("storyId", storyId);
  storyUploadForm.append("caption", "مرفق اختبار التحقق");

  const storyUploadRes = await citizen.req("/api/uploads", {
    method: "POST",
    body: storyUploadForm,
  });
  assert(
    storyUploadRes.status === 201 && storyUploadRes.body.attachment?.id,
    "Citizen uploaded private story attachment (201)"
  );
  const attachmentId = storyUploadRes.body.attachment.id;

  const anonFileAttempt = await anon.req(`/api/files/${attachmentId}`);
  assert(anonFileAttempt.status === 401, "Anonymous download of private attachment blocked (401)");

  const ownerFileRes = await citizen.req(`/api/files/${attachmentId}`);
  assert(
    ownerFileRes.status === 200 && ownerFileRes.body === evidenceText,
    "Authorized story owner downloaded exact uploaded bytes from Object Storage (200)"
  );

  // Journalist verification document upload -> blocked for citizen, allowed for Admin
  const credText = `WESAL Journalist Syndicate Proof (${ts})`;
  const verifForm = new FormData();
  verifForm.append("file", new Blob([credText], { type: "text/plain" }), `syndicate-${ts}.txt`);
  verifForm.append("purpose", "verification");
  verifForm.append("documentType", "SYNDICATE_CARD");

  const verifUploadRes = await journalist.req("/api/uploads", {
    method: "POST",
    body: verifForm,
  });
  assert(
    verifUploadRes.status === 201 && verifUploadRes.body.document?.id,
    "Journalist uploaded private verification document (201)"
  );
  const docId = verifUploadRes.body.document.id;

  const citizenDocAttempt = await citizen.req(`/api/files/${docId}?type=verification`);
  assert(citizenDocAttempt.status === 403, "Citizen blocked from journalist verification document (403)");

  const adminDocRes = await admin.req(`/api/files/${docId}?type=verification`);
  assert(
    adminDocRes.status === 200 && adminDocRes.body === credText,
    "Admin downloaded journalist verification document from Object Storage (200)"
  );

  console.log("\n========================================================");
  console.log("ALL WESAL | وِصال END-TO-END VERIFICATION CHECKS PASSED!");
  console.log("========================================================\n");
}

run().catch((err) => {
  console.error("\nE2E TEST FAILED:", err);
  process.exit(1);
});
