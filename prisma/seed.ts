import dns from "dns";
import net from "net";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import bcrypt from "bcryptjs";

dns.setDefaultResultOrder("ipv4first");
net.setDefaultAutoSelectFamilyAttemptTimeout?.(5000);

try {
  process.loadEnvFile?.(".env");
} catch {
  // .env may already be injected by environment (CI/Vercel)
}

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
const pool = connectionString ? new Pool({ connectionString }) : null;
const prisma = pool
  ? new PrismaClient({ adapter: new PrismaPg(pool) })
  : new PrismaClient();

async function main() {
  console.log("Seeding WESAL | وِصال database for Qena Governorate...");

  // -------------------------------------------------------------------------
  // 1. STORY CATEGORIES (All 11 requested categories)
  // -------------------------------------------------------------------------
  const categoriesData = [
    {
      slug: "health",
      nameAr: "الصحة والخدمات الطبية",
      nameEn: "Health & Medical Issues",
      descriptionAr: "المستشفيات، الوحدات الصحية، التأمين الصحي، والمبادرات الطبية في قنا.",
      descriptionEn: "Hospitals, health units, medical care, and public health initiatives in Qena.",
      iconName: "HeartPulse",
      colorHex: "#087681",
      sortOrder: 1,
    },
    {
      slug: "economic",
      nameAr: "الشأن الاقتصادي",
      nameEn: "Economic Issues",
      descriptionAr: "الأسواق المحلية، الحرف التراثية، الاستثمار، وفرص العمل في محافظة قنا.",
      descriptionEn: "Local markets, heritage crafts, investment, and livelihoods in Qena.",
      iconName: "TrendingUp",
      colorHex: "#C9A66B",
      sortOrder: 2,
    },
    {
      slug: "social",
      nameAr: "القضايا الاجتماعية والمجتمعية",
      nameEn: "Social & Community Issues",
      descriptionAr: "البنية التحتية، المياه، الطرق، والخدمات اليومية للمواطنين والقرى.",
      descriptionEn: "Infrastructure, utilities, roads, and everyday community needs.",
      iconName: "Users",
      colorHex: "#087F83",
      sortOrder: 3,
    },
    {
      slug: "political",
      nameAr: "الشأن العام والمحليات",
      nameEn: "Political & Public Affairs",
      descriptionAr: "المجالس المحلية، القرارات التنفيذية، والرقابة المجتمعية في قنا.",
      descriptionEn: "Local governance, public policy, and civic accountability in Qena.",
      iconName: "Landmark",
      colorHex: "#253638",
      sortOrder: 4,
    },
    {
      slug: "education",
      nameAr: "التعليم والمدارس",
      nameEn: "Education",
      descriptionAr: "المدارس، جامعة جنوب الوادي، التطوير التعليمي، وتحديات الطلاب.",
      descriptionEn: "Schools, South Valley University, and educational development.",
      iconName: "GraduationCap",
      colorHex: "#087681",
      sortOrder: 5,
    },
    {
      slug: "sports",
      nameAr: "الرياضة ومراكز الشباب",
      nameEn: "Sports",
      descriptionAr: "الأندية القنائية، مراكز الشباب، والمواهب الرياضية المحلية.",
      descriptionEn: "Local sports clubs, youth centers, and athletic talents in Qena.",
      iconName: "Trophy",
      colorHex: "#F5A23A",
      sortOrder: 6,
    },
    {
      slug: "environment",
      nameAr: "البيئة والزراعة والنيل",
      nameEn: "Environmental Issues",
      descriptionAr: "حماية نهر النيل، قصب السكر، التشجير، وإدارة المخلفات في قنا.",
      descriptionEn: "Nile protection, sugarcane agriculture, greening, and environmental issues.",
      iconName: "Leaf",
      colorHex: "#168B54",
      sortOrder: 7,
    },
    {
      slug: "human-interest",
      nameAr: "قصص إنسانية",
      nameEn: "Human-Interest Stories",
      descriptionAr: "حكايات مؤثرة من بيوت وقرى قنا تعكس الكفاح والتضامن الإنساني.",
      descriptionEn: "Moving personal journeys of resilience and humanity across Qena.",
      iconName: "HeartHandshake",
      colorHex: "#C9A66B",
      sortOrder: 8,
    },
    {
      slug: "success-stories",
      nameAr: "قصص نجاح ملهمة",
      nameEn: "Inspiring Success Stories",
      descriptionAr: "شباب ورائدات أعمال ومبتكرون من أبناء قنا حققوا إنجازات لافتة.",
      descriptionEn: "Entrepreneurs, innovators, and achievers making an impact from Qena.",
      iconName: "Sparkles",
      colorHex: "#F5A23A",
      sortOrder: 9,
    },
    {
      slug: "community-initiatives",
      nameAr: "المبادرات المجتمعية",
      nameEn: "Community Initiatives",
      descriptionAr: "الحملات التطوعية، التجميل، التكافل، والعمل الأهلي في المراكز والقرى.",
      descriptionEn: "Volunteer campaigns, civic beautification, and grassroots solidarity.",
      iconName: "HandHeart",
      colorHex: "#168B54",
      sortOrder: 10,
    },
    {
      slug: "other",
      nameAr: "قصص محلية أخرى",
      nameEn: "Other Local Stories",
      descriptionAr: "التراث القنائي، الثقافة، الفنون الشعبية، وكل حكاية محلية تستحق التوثيق.",
      descriptionEn: "Qena heritage, culture, folk arts, and other local stories worth telling.",
      iconName: "Compass",
      colorHex: "#087F83",
      sortOrder: 11,
    },
  ];

  const categories: Record<string, string> = {};
  for (const c of categoriesData) {
    const rec = await prisma.storyCategory.upsert({
      where: { slug: c.slug },
      update: c,
      create: c,
    });
    categories[c.slug] = rec.id;
  }

  // -------------------------------------------------------------------------
  // 2. QENA GOVERNORATE GEOGRAPHICAL SYSTEM (All 9 Official Centers + Villages)
  // -------------------------------------------------------------------------
  const centersData = [
    {
      slug: "qena",
      nameAr: "مركز ومدينة قنا",
      nameEn: "Qena City & Center",
      lat: 26.1551,
      lng: 32.716,
      mapX: 55,
      mapY: 48,
      villages: [
        { slug: "qena-dendera", nameAr: "دندرة", nameEn: "Dendera" },
        { slug: "qena-ashraf", nameAr: "الأشراف القبلية", nameEn: "Al-Ashraf Al-Qibliya" },
        { slug: "qena-abnoud", nameAr: "أبنود", nameEn: "Abnoud" },
        { slug: "qena-mahrousa", nameAr: "المحروسة", nameEn: "Al-Mahrousa" },
        { slug: "qena-new-qena", nameAr: "مدينة قنا الجديدة", nameEn: "New Qena City" },
      ],
    },
    {
      slug: "qus",
      nameAr: "مركز قوص",
      nameEn: "Qus",
      lat: 25.9141,
      lng: 32.7636,
      mapX: 60,
      mapY: 78,
      villages: [
        { slug: "qus-hegaza", nameAr: "حجازة قبلي", nameEn: "Hegaza Qibli" },
        { slug: "qus-khozam", nameAr: "خزام", nameEn: "Khozam" },
        { slug: "qus-kalalees", nameAr: "الكلالسة", nameEn: "Al-Kalalsa" },
        { slug: "qus-al-aliqat", nameAr: "العليقات", nameEn: "Al-Aliqat" },
      ],
    },
    {
      slug: "naqada",
      nameAr: "مركز نقادة",
      nameEn: "Naqada",
      lat: 25.9014,
      lng: 32.7244,
      mapX: 43,
      mapY: 76,
      villages: [
        { slug: "naqada-toukh", nameAr: "طوخ", nameEn: "Toukh" },
        { slug: "naqada-khatara", nameAr: "الخطارة", nameEn: "Al-Khatara" },
        { slug: "naqada-zawayda", nameAr: "الزوايدة", nameEn: "Al-Zawayda" },
        { slug: "naqada-bahary-qamoula", nameAr: "بحري قمولا", nameEn: "Bahary Qamoula" },
      ],
    },
    {
      slug: "qift",
      nameAr: "مركز قفط",
      nameEn: "Qift",
      lat: 25.9986,
      lng: 32.8153,
      mapX: 67,
      mapY: 64,
      villages: [
        { slug: "qift-barahma", nameAr: "البراهمة", nameEn: "Al-Barahma" },
        { slug: "qift-qalaa", nameAr: "القلعة", nameEn: "Al-Qalaa" },
        { slug: "qift-kift-industrial", nameAr: "المنطقة الصناعية بكلاحين قفط", nameEn: "Kalaheen Industrial Zone" },
      ],
    },
    {
      slug: "dishna",
      nameAr: "مركز دشنا",
      nameEn: "Dishna",
      lat: 26.1247,
      lng: 32.4706,
      mapX: 42,
      mapY: 34,
      villages: [
        { slug: "dishna-faou", nameAr: "فاو قبلي", nameEn: "Faw Qibli" },
        { slug: "dishna-abu-mannaa", nameAr: "أبو مناع بحري", nameEn: "Abu Mannaa Bahari" },
        { slug: "dishna-semata", nameAr: "السمطا", nameEn: "Al-Samata" },
      ],
    },
    {
      slug: "nag-hammadi",
      nameAr: "مركز نجع حمادي",
      nameEn: "Nag Hammadi",
      lat: 26.0495,
      lng: 32.2414,
      mapX: 30,
      mapY: 25,
      villages: [
        { slug: "nh-how", nameAr: "هو", nameEn: "How" },
        { slug: "nh-bahgoura", nameAr: "بهجورة", nameEn: "Bahgoura" },
        { slug: "nh-shoaib", nameAr: "أولاد نجم", nameEn: "Awlad Nagm" },
        { slug: "nh-aluminum", nameAr: "مدينة الألومنيوم", nameEn: "Aluminum City" },
      ],
    },
    {
      slug: "abu-tesht",
      nameAr: "مركز أبوتشت",
      nameEn: "Abu Tesht",
      lat: 26.1158,
      lng: 32.1181,
      mapX: 16,
      mapY: 16,
      villages: [
        { slug: "at-qara", nameAr: "القارة", nameEn: "Al-Qara" },
        { slug: "at-samhoud", nameAr: "سمهود", nameEn: "Samhoud" },
        { slug: "at-kasr", nameAr: "القصر", nameEn: "Al-Qasr" },
      ],
    },
    {
      slug: "farshut",
      nameAr: "مركز فرشوط",
      nameEn: "Farshut",
      lat: 26.0545,
      lng: 32.1636,
      mapX: 23,
      mapY: 20,
      villages: [
        { slug: "farshut-araki", nameAr: "العركي", nameEn: "Al-Araki" },
        { slug: "farshut-dahasa", nameAr: "الدهسة", nameEn: "Al-Dahasa" },
      ],
    },
    {
      slug: "el-waqf",
      nameAr: "مركز الوقف",
      nameEn: "El-Waqf",
      lat: 26.1353,
      lng: 32.3905,
      mapX: 36,
      mapY: 42,
      villages: [
        { slug: "waqf-qalamina", nameAr: "القلمينا", nameEn: "Al-Qalamina" },
        { slug: "waqf-marashda", nameAr: "المراشدة", nameEn: "Al-Marashda" },
      ],
    },
  ];

  const areas: Record<string, string> = {};
  for (const center of centersData) {
    const rec = await prisma.geographicArea.upsert({
      where: { slug: center.slug },
      update: {
        nameAr: center.nameAr,
        nameEn: center.nameEn,
        type: "CENTER",
        lat: center.lat,
        lng: center.lng,
        mapX: center.mapX,
        mapY: center.mapY,
        isActive: true,
      },
      create: {
        slug: center.slug,
        nameAr: center.nameAr,
        nameEn: center.nameEn,
        type: "CENTER",
        lat: center.lat,
        lng: center.lng,
        mapX: center.mapX,
        mapY: center.mapY,
        isActive: true,
      },
    });
    areas[center.slug] = rec.id;

    for (const v of center.villages) {
      await prisma.geographicArea.upsert({
        where: { slug: v.slug },
        update: {
          nameAr: v.nameAr,
          nameEn: v.nameEn,
          type: "VILLAGE",
          parentId: rec.id,
          isActive: true,
        },
        create: {
          slug: v.slug,
          nameAr: v.nameAr,
          nameEn: v.nameEn,
          type: "VILLAGE",
          parentId: rec.id,
          isActive: true,
        },
      });
    }
  }

  // -------------------------------------------------------------------------
  // 3. SUBSCRIPTION PLANS (Configurable by Admin — Separate Citizen & Journalist)
  // -------------------------------------------------------------------------
  const plansData = [
    {
      code: "CITIZEN_FREE",
      audience: "CITIZEN",
      tier: "FREE",
      nameAr: "الباقة الأساسية لأصحاب القصص",
      nameEn: "Citizen Free Plan",
      descriptionAr: "كل ما تحتاجه لمشاركة قصتك أو قضيتك المحلية ومتابعتها مع صحفي موثق في قنا.",
      descriptionEn: "Everything you need to submit local stories and track progress with verified Qena journalists.",
      priceEgp: 0,
      billingCycle: "MONTHLY",
      featuresArJson: JSON.stringify([
        "إنشاء حساب مواطن موثوق وآمن",
        "إرسال حتى 3 قصص شهرياً مع رمز تتبع فريد",
        "متابعة مراحل المراجعة والتحقيق خطوة بخطوة",
        "إشعارات أساسية عند تحديث حالة القصة",
        "رفع مرفقات بحد أقصى 10 ميجابايت لكل قصة",
      ]),
      featuresEnJson: JSON.stringify([
        "Create a secure citizen account",
        "Submit up to 3 stories per month with unique tracking ID",
        "Track review and investigation status step-by-step",
        "Essential status update notifications",
        "Up to 10 MB attachment uploads per story",
      ]),
      limitsJson: JSON.stringify({
        maxStoriesPerMonth: 3,
        maxUploadMb: 10,
        extendedTracking: false,
        advancedNotifications: false,
      }),
      sortOrder: 1,
    },
    {
      code: "CITIZEN_ADVANCED",
      audience: "CITIZEN",
      tier: "ADVANCED",
      nameAr: "الباقة المتقدمة لأصحاب القصص",
      nameEn: "Citizen Advanced Plan",
      descriptionAr: "مساحة أكبر للملفات والأدلة، وحد إرسال أعلى، وأدوات متابعة موسّعة دون أي تأثير على أولوية النشر التحريرية.",
      descriptionEn: "Higher submission & storage capacity with extended tracking tools (never affects editorial impartiality).",
      priceEgp: 99,
      billingCycle: "MONTHLY",
      featuresArJson: JSON.stringify([
        "إرسال حتى 15 قصة ومبادرة شهرياً",
        "مساحة مرفقات ومستندات حتى 50 ميجابايت",
        "أدوات متابعة موسّعة وسجل زمني تفصيلي للملفات",
        "إشعارات فورية متقدمة لطلبات التواصل والتحديثات",
        "إدارة متعددة للمسودات والمستندات التكميلية",
      ]),
      featuresEnJson: JSON.stringify([
        "Submit up to 15 stories & initiatives per month",
        "Expanded 50 MB evidence & document storage",
        "Extended timeline tracking and dossier organization",
        "Real-time advanced contact & status alerts",
        "Multi-draft & supplementary evidence management",
      ]),
      limitsJson: JSON.stringify({
        maxStoriesPerMonth: 15,
        maxUploadMb: 50,
        extendedTracking: true,
        advancedNotifications: true,
      }),
      sortOrder: 2,
    },
    {
      code: "JOURNALIST_FREE",
      audience: "JOURNALIST",
      tier: "FREE",
      nameAr: "الباقة الأساسية للصحفيين الموثقين",
      nameEn: "Journalist Free Plan",
      descriptionAr: "توثيق مجاني بالكامل بعد المراجعة الإدارية، مع وصول للوحة الصحفي والقصص المقترحة الأساسية.",
      descriptionEn: "100% free administrative verification with access to the journalist dashboard and core story leads.",
      priceEgp: 0,
      billingCycle: "MONTHLY",
      featuresArJson: JSON.stringify([
        "حساب صحفي موثق بالكامل (التوثيق مجاني ولا يخضع للاشتراك)",
        "استقبال حتى 10 توصيات ذكية لقصص قنا شهرياً",
        "فلاتر البحث الأساسية حسب التصنيف والمركز",
        "لوحة تحكم للتحقيقات الجارية والتواصل الآمن",
        "حفظ حتى 15 قصة للمتابعة اللاحقة",
      ]),
      featuresEnJson: JSON.stringify([
        "Fully verified journalist badge (verification is ALWAYS free)",
        "Up to 10 intelligent Qena story recommendations monthly",
        "Standard filters by category and Qena district",
        "Investigation workflow & secure citizen messaging",
        "Save up to 15 stories for later review",
      ]),
      limitsJson: JSON.stringify({
        maxRecommendedLeads: 10,
        maxSavedStories: 15,
        customAlerts: false,
        advancedFilters: false,
        advancedAnalytics: false,
      }),
      sortOrder: 3,
    },
    {
      code: "JOURNALIST_ADVANCED",
      audience: "JOURNALIST",
      tier: "ADVANCED",
      nameAr: "الباقة المتقدمة لغرفة التحقيق",
      nameEn: "Journalist Advanced Newsroom",
      descriptionAr: "أدوات بحث متقدمة، تنبيهات مخصصة حسب المركز والتصنيف، وتحليلات أداء موسعة للصحفيين الموثقين.",
      descriptionEn: "Advanced filters, custom district/category alerts, expanded saved archive, and newsroom analytics.",
      priceEgp: 199,
      billingCycle: "MONTHLY",
      featuresArJson: JSON.stringify([
        "فلاتر متقدمة متعددة الأبعاد (الأولوية، الملاءمة، القرية)",
        "توصيات ذكية غير محدودة لقصص محافظة قنا",
        "تنبيهات مخصصة فورية حسب المركز والتصنيف والكلمات المفتاحية",
        "أدوات متقدمة لإدارة التحقيقات والتحديثات الموثقة",
        "حفظ غير محدود للقصص وتحليلات أداء تفصيلية",
      ]),
      featuresEnJson: JSON.stringify([
        "Multi-criteria advanced story filters & relevance sorting",
        "Unlimited intelligent Qena story recommendations",
        "Custom instant alerts by district, category & keywords",
        "Advanced investigation & verified update tools",
        "Unlimited saved stories & editorial impact analytics",
      ]),
      limitsJson: JSON.stringify({
        maxRecommendedLeads: 999,
        maxSavedStories: 500,
        customAlerts: true,
        advancedFilters: true,
        advancedAnalytics: true,
      }),
      sortOrder: 4,
    },
  ];

  const plans: Record<string, string> = {};
  for (const p of plansData) {
    const rec = await prisma.subscriptionPlan.upsert({
      where: { code: p.code },
      update: p,
      create: p,
    });
    plans[p.code] = rec.id;
  }

  // -------------------------------------------------------------------------
  // 4. PLATFORM SETTINGS
  // -------------------------------------------------------------------------
  const settings = [
    {
      key: "editorial_ethics_notice_ar",
      value:
        "تلتزم منصة وِصال باستقلال التحرير التام: توثيق الصحفيين مجاني ويخضع لمراجعة إدارية دقيقة، ولا يُمنح أي تفضيل للنشر مقابل اشتراكات مالية.",
      description: "Official editorial independence notice (Arabic)",
    },
    {
      key: "moderation_sla_hours",
      value: "24",
      description: "Target editorial moderation turnaround in hours",
    },
    {
      key: "allow_public_registration",
      value: "true",
      description: "Allow new citizen and journalist registrations",
    },
    {
      key: "support_phone",
      value: "+20 96 533 0190",
      description: "WESAL Qena Newsroom Support Phone",
    },
    {
      key: "support_email",
      value: "desk@wesal-qena.eg",
      description: "WESAL Qena Editorial Desk Email",
    },
  ];

  for (const s of settings) {
    await prisma.platformSetting.upsert({
      where: { key: s.key },
      update: s,
      create: s,
    });
  }

  // -------------------------------------------------------------------------
  // 5. CORE USERS (Admin, Moderator, Verified Journalists, Pending Journalist, Citizens)
  // -------------------------------------------------------------------------
  const adminPasswordHash = await bcrypt.hash("Admin@Wesal2026", 12);
  const journalistPasswordHash = await bcrypt.hash("Journalist@2026", 12);
  const citizenPasswordHash = await bcrypt.hash("Citizen@2026", 12);

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@wesal-qena.eg" },
    update: {},
    create: {
      email: "admin@wesal-qena.eg",
      phone: "01000000001",
      passwordHash: adminPasswordHash,
      fullName: "د. طارق عبد الرحمن الشاذلي",
      role: "ADMIN",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    },
  });

  await prisma.user.upsert({
    where: { email: "moderator@wesal-qena.eg" },
    update: {},
    create: {
      email: "moderator@wesal-qena.eg",
      phone: "01000000002",
      passwordHash: adminPasswordHash,
      fullName: "أ. سلمى محمود القناوي",
      role: "MODERATOR",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    },
  });

  // Verified Journalist 1 — Health & Community (Qena & Naqada)
  const journalist1 = await prisma.user.upsert({
    where: { email: "ahmed.journalist@wesal-qena.eg" },
    update: {},
    create: {
      email: "ahmed.journalist@wesal-qena.eg",
      phone: "01012345601",
      passwordHash: journalistPasswordHash,
      fullName: "أ. أحمد محمود الدندراوي",
      role: "JOURNALIST",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    },
  });

  const jp1 = await prisma.journalistProfile.upsert({
    where: { userId: journalist1.id },
    update: {},
    create: {
      userId: journalist1.id,
      mediaOrganization: "جريدة صوت الجنوب القنائي",
      professionalTitle: "محرر تحقيقات استقصائية وملف الصحة",
      syndicateNumber: "JS-EG-14892",
      credentialsSummary: "عضو نقابة الصحفيين المصريين، خبرة 11 عاماً في تغطية الملف الصحي والخدمات العامة بمحافظة قنا.",
      portfolioLinksJson: JSON.stringify([
        { title: "ملف تطوير المستشفيات المركزية بالصعيد", url: "https://wesal-qena.eg/stories" },
      ]),
      bio: "صحفي استقصائي متخصص في قضايا الصحة العامة والمرافق والخدمات المجتمعية بمراكز قنا ونقادة وقفط. أؤمن بأن الصحافة المحلية الدقيقة قادرة على صنع فارق حقيقي في حياة المواطنين.",
      yearsOfExperience: 11,
      verificationStatus: "VERIFIED",
      verificationNotes: "تمت مطابقة كارنيه نقابة الصحفيين وخطاب جهة العمل.",
      verifiedById: adminUser.id,
      verifiedAt: new Date("2026-01-15T10:00:00Z"),
      isAvailable: true,
      maxActiveInvestigations: 6,
      showPublicContact: true,
      publicEmail: "ahmed.dendrawi@wesal-qena.eg",
    },
  });

  // Verified Journalist 2 — Youth, Success Stories & Education (Qena, Qus, Dishna)
  const journalist2 = await prisma.user.upsert({
    where: { email: "nadia.journalist@wesal-qena.eg" },
    update: {},
    create: {
      email: "nadia.journalist@wesal-qena.eg",
      phone: "01012345602",
      passwordHash: journalistPasswordHash,
      fullName: "أ. نادية حسن القوصي",
      role: "JOURNALIST",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    },
  });

  const jp2 = await prisma.journalistProfile.upsert({
    where: { userId: journalist2.id },
    update: {},
    create: {
      userId: journalist2.id,
      mediaOrganization: "منصة قنا الثقافية والإخبارية",
      professionalTitle: "صحفية متخصصة في التعليم وريادة الأعمال والمبادرات",
      syndicateNumber: "JS-EG-19204",
      credentialsSummary: "حاصلة على جائزة الصحافة التنموية بصعيد مصر، متخصصة في تغطية المبادرات الشبابية والتعليم الجامعي.",
      portfolioLinksJson: JSON.stringify([
        { title: "رواد التكنولوجيا في جنوب الوادي", url: "https://wesal-qena.eg/stories" },
      ]),
      bio: "أرصد قصص النجاح الملهمة والمبادرات المجتمعية وتحديات التعليم في قوص وقنا ودشنا، مع تركيز خاص على تمكين الشباب والمرأة القنائية.",
      yearsOfExperience: 8,
      verificationStatus: "VERIFIED",
      verificationNotes: "موثقة عبر النقابة وخطاب المؤسسة الإعلامية.",
      verifiedById: adminUser.id,
      verifiedAt: new Date("2026-02-01T09:30:00Z"),
      isAvailable: true,
      maxActiveInvestigations: 5,
      showPublicContact: false,
    },
  });

  // Verified Journalist 3 — Environment, Economy & Agriculture (Nag Hammadi, Abu Tesht, Farshut, El-Waqf)
  const journalist3 = await prisma.user.upsert({
    where: { email: "khaled.journalist@wesal-qena.eg" },
    update: {},
    create: {
      email: "khaled.journalist@wesal-qena.eg",
      phone: "01012345603",
      passwordHash: journalistPasswordHash,
      fullName: "أ. خالد إبراهيم النجعاوي",
      role: "JOURNALIST",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    },
  });

  const jp3 = await prisma.journalistProfile.upsert({
    where: { userId: journalist3.id },
    update: {},
    create: {
      userId: journalist3.id,
      mediaOrganization: "بوابة شمال قنا الاقتصادية",
      professionalTitle: "محرر الشؤون الاقتصادية والبيئية والزراعية",
      syndicateNumber: "JS-EG-16530",
      credentialsSummary: "محرر اقتصادي وبيئي متخصص في قطاع قصب السكر والصناعة ومياه النيل بشمال قنا.",
      portfolioLinksJson: JSON.stringify([]),
      bio: "أغطي ملفات الاقتصاد المحلي والبيئة والزراعة والبنية التحتية في نجع حمادي وأبوتشت وفرشوط والوقف منذ أكثر من تسع سنوات.",
      yearsOfExperience: 9,
      verificationStatus: "VERIFIED",
      verificationNotes: "تم التحقق من عضوية النقابة والسجل المهني.",
      verifiedById: adminUser.id,
      verifiedAt: new Date("2026-02-10T11:00:00Z"),
      isAvailable: true,
      maxActiveInvestigations: 5,
      showPublicContact: true,
      publicEmail: "khaled.naghammadi@wesal-qena.eg",
    },
  });

  // Pending Verification Journalist (for Admin Verification Queue testing!)
  const pendingJournalist = await prisma.user.upsert({
    where: { email: "pending.journalist@wesal-qena.eg" },
    update: {},
    create: {
      email: "pending.journalist@wesal-qena.eg",
      phone: "01012345604",
      passwordHash: journalistPasswordHash,
      fullName: "أ. مصطفى جمال القفطي",
      role: "JOURNALIST",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    },
  });

  const jpPending = await prisma.journalistProfile.upsert({
    where: { userId: pendingJournalist.id },
    update: {},
    create: {
      userId: pendingJournalist.id,
      mediaOrganization: "مراسل محلي — إذاعة جنوب الصعيد",
      professionalTitle: "مراسل ميداني للرياضة والشأن العام",
      syndicateNumber: "APP-QNA-2026-88",
      credentialsSummary: "خبرة 4 سنوات في التغطية الميدانية للأنشطة الرياضية والشبابية بمركز قفط وقوص.",
      portfolioLinksJson: JSON.stringify([]),
      bio: "مراسل ميداني مهتم بتسليط الضوء على مراكز الشباب والرياضة المحلية في قفط وقوص.",
      yearsOfExperience: 4,
      verificationStatus: "UNDER_REVIEW",
      verificationNotes: "بانتظار مراجعة خطاب التكليف الإعلامي.",
      isAvailable: true,
      maxActiveInvestigations: 4,
    },
  });

  // Seed Journalist Interests (matching algorithm inputs)
  const existingInterestsCount = await prisma.journalistInterest.count();
  if (existingInterestsCount === 0) {
    await prisma.journalistInterest.createMany({
      data: [
        // Ahmed: Health, Social, Political in Qena, Naqada, Qift
        { journalistProfileId: jp1.id, categoryId: categories["health"], keywords: "مستشفى، تأمين صحي، أدوية، وحدة صحية، طوارئ، علاج" },
        { journalistProfileId: jp1.id, categoryId: categories["social"], keywords: "مياه شرب، صرف صحي، طرق، كهرباء، خدمات" },
        { journalistProfileId: jp1.id, categoryId: categories["political"], keywords: "مجلس مدينة، محليات، شكاوى" },
        { journalistProfileId: jp1.id, areaId: areas["qena"] },
        { journalistProfileId: jp1.id, areaId: areas["naqada"] },
        { journalistProfileId: jp1.id, areaId: areas["qift"] },

        // Nadia: Education, Success Stories, Community Initiatives, Human Interest in Qena, Qus, Dishna
        { journalistProfileId: jp2.id, categoryId: categories["education"], keywords: "مدرسة، جامعة جنوب الوادي، طلاب، فصول، معلمين" },
        { journalistProfileId: jp2.id, categoryId: categories["success-stories"], keywords: "تكنولوجيا، ريادة أعمال، ابتكار، مشروع، شباب" },
        { journalistProfileId: jp2.id, categoryId: categories["community-initiatives"], keywords: "تطوع، تشجير، نظافة، مبادرة شبابية، تكافل" },
        { journalistProfileId: jp2.id, categoryId: categories["human-interest"], keywords: "قصة إنسانية، كفاح، أسرة" },
        { journalistProfileId: jp2.id, areaId: areas["qena"] },
        { journalistProfileId: jp2.id, areaId: areas["qus"] },
        { journalistProfileId: jp2.id, areaId: areas["dishna"] },

        // Khaled: Economic, Environment, Social in Nag Hammadi, Abu Tesht, Farshut, El-Waqf
        { journalistProfileId: jp3.id, categoryId: categories["economic"], keywords: "أسواق، مصنع السكر، ألومنيوم، عمالة، حرف يدوية، فركة نقادة" },
        { journalistProfileId: jp3.id, categoryId: categories["environment"], keywords: "نهر النيل، زراعة، قصب، ري شمسي، تلوث، بيئة" },
        { journalistProfileId: jp3.id, categoryId: categories["social"], keywords: "كوبري، محطة مياه، قطار، مواصلات" },
        { journalistProfileId: jp3.id, areaId: areas["nag-hammadi"] },
        { journalistProfileId: jp3.id, areaId: areas["abu-tesht"] },
        { journalistProfileId: jp3.id, areaId: areas["farshut"] },
        { journalistProfileId: jp3.id, areaId: areas["el-waqf"] },

        // Pending journalist interests
        { journalistProfileId: jpPending.id, categoryId: categories["sports"], keywords: "مركز شباب، ملعب، كرة قدم، ناشئين" },
        { journalistProfileId: jpPending.id, areaId: areas["qift"] },
        { journalistProfileId: jpPending.id, areaId: areas["qus"] },
      ],
    });
  }

  // Citizens
  const citizen1 = await prisma.user.upsert({
    where: { email: "citizen@wesal-qena.eg" },
    update: {},
    create: {
      email: "citizen@wesal-qena.eg",
      phone: "01112345601",
      passwordHash: citizenPasswordHash,
      fullName: "محمود عبد الله الحسن",
      role: "CITIZEN",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    },
  });

  await prisma.citizenProfile.upsert({
    where: { userId: citizen1.id },
    update: {},
    create: {
      userId: citizen1.id,
      areaId: areas["qena"],
      village: "دندرة",
      bio: "مهندس مدني ومهتم بقضايا الخدمات العامة والتنمية في مركز قنا.",
      allowJournalistContactDefault: true,
      confidentialityDefault: false,
    },
  });

  const citizen2 = await prisma.user.upsert({
    where: { email: "fatma.citizen@wesal-qena.eg" },
    update: {},
    create: {
      email: "fatma.citizen@wesal-qena.eg",
      phone: "01112345602",
      passwordHash: citizenPasswordHash,
      fullName: "فاطمة الزهراء علي",
      role: "CITIZEN",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    },
  });

  await prisma.citizenProfile.upsert({
    where: { userId: citizen2.id },
    update: {},
    create: {
      userId: citizen2.id,
      areaId: areas["naqada"],
      village: "طوخ",
      bio: "معلمة ومهتمة بالتعليم والتراث الحرفي في نقادة.",
      allowJournalistContactDefault: true,
      confidentialityDefault: true,
    },
  });

  // Assign default active subscriptions
  const existingSubCount = await prisma.userSubscription.count();
  if (existingSubCount === 0) {
    await prisma.userSubscription.createMany({
      data: [
        { userId: citizen1.id, planId: plans["CITIZEN_FREE"], status: "ACTIVE" },
        { userId: citizen2.id, planId: plans["CITIZEN_FREE"], status: "ACTIVE" },
        { userId: journalist1.id, planId: plans["JOURNALIST_ADVANCED"], status: "ACTIVE" },
        { userId: journalist2.id, planId: plans["JOURNALIST_FREE"], status: "ACTIVE" },
        { userId: journalist3.id, planId: plans["JOURNALIST_FREE"], status: "ACTIVE" },
        { userId: pendingJournalist.id, planId: plans["JOURNALIST_FREE"], status: "ACTIVE" },
      ],
    });
  }

  // -------------------------------------------------------------------------
  // 6. STORY SUBMISSIONS & PUBLISHED WESAL ARTICLES (100% Real Workflow Chain)
  // -------------------------------------------------------------------------
  const existingStories = await prisma.storySubmission.count();
  if (existingStories === 0) {
    // --- PUBLISHED STORIES (4 authentic Qena WESAL investigations) ---
    const pubStory1 = await prisma.storySubmission.create({
      data: {
        trackingCode: "WSL-QNA-2026-1001",
        citizenId: citizen1.id,
        categoryId: categories["health"],
        areaId: areas["qena"],
        village: "وسط مدينة قنا",
        relatedLocation: "مستشفى قنا العام — قسم الاستقبال والطوارئ",
        title: "تطوير مستشفى قنا العام لدعم الخدمات الصحية والطوارئ",
        publicSummary: "رصد مواطنو مدينة قنا الحاجة لتوسعة قسم الاستقبال وتحديث أجهزة الأشعة بمستشفى قنا العام، وهو ما تابعته منصة وصال ميدانياً.",
        detailedDescription: "تقدم عدد من أهالي قنا ودندرة بمقترح موثق حول ضغط الحالات في قسم الاستقبال بمستشفى قنا العام وضرورة زيادة ساعات عمل عيادات المساء وتحديث وحدة العناية المركزة.",
        status: "PUBLISHED",
        priority: "HIGH",
        allowJournalistContact: true,
        requestConfidentiality: false,
        assignedJournalistId: journalist1.id,
        submittedAt: new Date("2026-05-02T09:00:00Z"),
        approvedAt: new Date("2026-05-03T11:00:00Z"),
      },
    });

    const article1 = await prisma.publishedArticle.create({
      data: {
        slug: "qena-general-hospital-modernization-investigation",
        storyId: pubStory1.id,
        journalistId: journalist1.id,
        categoryId: categories["health"],
        areaId: areas["qena"],
        title: "تطوير مستشفى قنا العام لدعم الخدمات الصحية: كيف حوّلت أصوات الأهالي ملف الطوارئ إلى أولوية؟",
        subtitle: "تحقيق ميداني من داخل أقسام الاستقبال والعناية المركزة بعد تواصل أهالي قنا عبر منصة وِصال",
        summary: "تحقيق صحفي موثق يرصد خطة تحديث أقسام الطوارئ والأشعة المقطعية بمستشفى قنا العام، واستجابة مديرية الصحة لملاحظات المواطنين حول أوقات الانتظار.",
        content: `بدأت هذه القصة برسالة موثّقة وصلت عبر منصة «وِصال» من مجموعة من أهالي مركز قنا وقرية دندرة، عبّروا فيها عن تقديرهم للأطقم الطبية مع مطالبتهم بتخفيف التكدس اليومي في قسم الاستقبال والطوارئ بمستشفى قنا العام.\n\nبعد مراجعة فريق وِصال والتحقق الميداني على مدار عشرة أيام، التقينا بإدارة المستشفى وممثلي مديرية الشؤون الصحية بقنا، واطّلعنا على جداول التشغيل الفعلية ومعدلات التردد اليومي التي تتجاوز 900 حالة بين طوارئ وعيادات خارجية.\n\n### أبرز نتائج التحقيق الميداني\n\nكشف التحقيق أن تشغيل جهاز الأشعة المقطعية الجديد وتفعيل نظام الفرز السريع (Triage) في مدخل الطوارئ أسهم في خفض متوسط زمن الانتظار للحالات الحرجة بنسبة ملحوظة، فيما يجري استكمال تزويد وحدة العناية المركزة بأسِرّة إضافية وأجهزة تنفس صناعي حديثة.\n\n### صوت المواطن شريك في التطوير\n\nأكد مدير المستشفى خلال حديثه لـ«وِصال» أن الملاحظات الميدانية الموثقة تساعد الإدارة على توجيه الموارد نحو النقاط الأكثر احتياجاً، مشيراً إلى تخصيص مكتب لخدمة المواطنين لمتابعة شكاوى ذوي المرضى على مدار الساعة.\n\nوتواصل منصة «وِصال» متابعة الجدول الزمني لاستكمال تجهيز العيادات المسائية ونشر التحديثات الموثقة فور دخولها الخدمة.`,
        featuredImageUrl: "/images/story-hospital.jpg",
        status: "PUBLISHED",
        isFeatured: true,
        viewsCount: 428,
        publishedAt: new Date("2026-05-18T12:00:00Z"),
      },
    });

    await prisma.articleUpdate.create({
      data: {
        articleId: article1.id,
        authorId: journalist1.id,
        title: "تحديث موثق: بدء تشغيل نافذة الفرز السريع بالطوارئ",
        content: "أكدت جولة المتابعة الميدانية بدء العمل بنافذة الفرز الطبي الأولي وتوفير لوحات إرشادية واضحة للمترددين على المستشفى.",
        isVerifiedUpdate: true,
      },
    });

    const pubStory2 = await prisma.storySubmission.create({
      data: {
        trackingCode: "WSL-QNA-2026-1002",
        citizenId: citizen2.id,
        categoryId: categories["success-stories"],
        areaId: areas["qena"],
        village: "مدينة قنا الجديدة",
        relatedLocation: "حاضنة الأعمال التكنولوجية بجامعة جنوب الوادي",
        title: "قصة نجاح شابة قنائية في مجال التكنولوجيا وتطوير حلول الزراعة الذكية",
        publicSummary: "مهندسة برمجيات شابة من قنا تطور تطبيقاً لمساعدة مزارعي الصعيد في ترشيد مياه الري ومراقبة المحاصيل.",
        detailedDescription: "تواصلت معنا خريجة هندسة قنا لتسليط الضوء على فريقها الشاب الذي يطور برمجيات محلية لخدمة المزارعين في قنا وصعيد مصر.",
        status: "PUBLISHED",
        priority: "NORMAL",
        allowJournalistContact: true,
        requestConfidentiality: false,
        assignedJournalistId: journalist2.id,
        submittedAt: new Date("2026-05-10T14:00:00Z"),
        approvedAt: new Date("2026-05-11T10:00:00Z"),
      },
    });

    await prisma.publishedArticle.create({
      data: {
        slug: "qena-young-woman-tech-success-story",
        storyId: pubStory2.id,
        journalistId: journalist2.id,
        categoryId: categories["success-stories"],
        areaId: areas["qena"],
        title: "قصة نجاح شابة قنائية في مجال التكنولوجيا: من حاضنة قنا إلى حلول رقمية تخدم مزارعي الصعيد",
        subtitle: "كيف استطاعت المهندسة مريم عبد الناصر تأسيس فريق برمجي من قلب محافظة قنا دون مغادرة الصعيد",
        summary: "حكاية ملهمة لشابة من أبناء قنا حوّلت مشروع تخرجها إلى منصة تقنية تساعد المزارعين على متابعة جداول الري وتقليل الفاقد المائي.",
        content: `في مساحة عمل هادئة بمدينة قنا الجديدة، تعمل المهندسة الشابة مريم وفريقها المكون من ستة مطورين من خريجي جامعة جنوب الوادي على تطوير أدوات رقمية عملية تخاطب واقع المزارع الصعيدي بلغة بسيطة وواضحة.\n\nوصلت الحكاية إلى «وِصال» بهدف إبراز النماذج الشابة التي اختارت البقاء والابتكار داخل المحافظة. وخلال لقائنا بها، استعرضت كيف بدأت الفكرة من ملاحظة يومية في أراضي عائلتها بقرية المحروسة حول توقيتات الري وتقلبات الحرارة.\n\n### تقنية محلية بمقاييس احترافية\n\nيوفر التطبيق تنبيهات صوتية باللهجة المبسطة لمواعيد الري المثلى بناءً على نوع المحصول ودرجة الحرارة، كما يتيح للفلاحين التواصل مع مرشدين زراعيين معتمدين، مما ساعد 45 مزارعاً في التجربة الأولى على خفض استهلاك الوقود والمياه.\n\n### رسالة إلى شباب قنا\n\nتقول مريم في ختام حوارها مع «وِصال»: «الفرص ليست حكراً على العاصمة؛ كل تحدٍ محلي في قنا يحمل في طياته فكرة لمشروع نافع إذا وجدنا الدعم والتشبيك الإعلامي الصحيح».`,
        featuredImageUrl: "/images/story-tech.jpg",
        status: "PUBLISHED",
        isFeatured: true,
        viewsCount: 365,
        publishedAt: new Date("2026-05-24T10:00:00Z"),
      },
    });

    const pubStory3 = await prisma.storySubmission.create({
      data: {
        trackingCode: "WSL-QNA-2026-1003",
        citizenId: citizen1.id,
        categoryId: categories["environment"],
        areaId: areas["nag-hammadi"],
        village: "هو",
        relatedLocation: "الترع الزراعية وكورنيش النيل بنجع حمادي",
        title: "نهر النيل والري الشمسي في قرى نجع حمادي: مبادرة بيئية واعدة لحماية المياه",
        publicSummary: "مزارعون في مركز نجع حمادي يتجهون لمحطات الري بالطاقة الشمسية وتطهير المجاري المائية بالتعاون مع الجمعيات الأهلية.",
        detailedDescription: "توثيق تجربة مزارعي قرية هو في التحول للطاقة الشمسية وتأثيرها الإيجابي على تقليل التلوث وتكلفة زراعة قصب السكر.",
        status: "PUBLISHED",
        priority: "NORMAL",
        allowJournalistContact: true,
        requestConfidentiality: false,
        assignedJournalistId: journalist3.id,
        submittedAt: new Date("2026-05-15T08:00:00Z"),
        approvedAt: new Date("2026-05-16T09:00:00Z"),
      },
    });

    await prisma.publishedArticle.create({
      data: {
        slug: "nag-hammadi-nile-solar-irrigation-report",
        storyId: pubStory3.id,
        journalistId: journalist3.id,
        categoryId: categories["environment"],
        areaId: areas["nag-hammadi"],
        title: "ضفاف النيل في نجع حمادي تحتضن التحول للري الشمسي: أثر بيئي واقتصادي ملموس",
        subtitle: "جولة ميدانية ترصد كيف نجحت قرى شمال قنا في خفض الانبعاثات وتقليل تكلفة الري للمزارعين",
        summary: "تقرير استقصائي بيئي يوثق نتائج اعتماد وحدات الطاقة الشمسية في ري الأراضي الزراعية المطلة على النيل بمركز نجع حمادي.",
        content: `على امتداد الضفة الخصبة لنهر النيل بمركز نجع حمادي، لم تعد أصوات ماكينات الديزل القديمة وحدها التي تشق سكون الصباح؛ إذ بدأت ألواح الطاقة الشمسية ترسم مشهداً زراعياً جديداً أكثر هدوءاً ونظافة.\n\nبعد وصول القصة عبر منصة «وِصال»، أجرى فريق التحقيق جولة شملت 12 حوضاً زراعياً في قرية هو والمناطق المجاورة، واستمع إلى تجارب المزارعين الذين تشاركوا في تمويل محطات ضخ شمسية جماعية.\n\n### مكاسب مزدوجة للبيئة والفلاح\n\nأظهرت البيانات التي جمعناها انخفاض تكاليف التشغيل السنوية للمزارع بنحو 40% مقارنة بالسولار، إلى جانب حماية مياه الترع ونهر النيل من تسرب الزيوت والملوثات، مع تحسن ملحوظ في انتظام توزيع المياه خلال أشهر الصيف.`,
        featuredImageUrl: "/images/story-nile.jpg",
        status: "PUBLISHED",
        isFeatured: true,
        viewsCount: 294,
        publishedAt: new Date("2026-06-01T15:00:00Z"),
      },
    });

    const pubStory4 = await prisma.storySubmission.create({
      data: {
        trackingCode: "WSL-QNA-2026-1004",
        citizenId: citizen1.id,
        categoryId: categories["community-initiatives"],
        areaId: areas["qus"],
        village: "مدينة قوص",
        relatedLocation: "الشوارع الرئيسية ومدخل مدينة قوص",
        title: "مبادرة شبابية لتشجير وتجميل شوارع قوص بجهود تطوعية منظمة",
        publicSummary: "مجموعة من متطوعي قوص يطلقون حملة أسبوعية لزراعة أشجار النخيل والظل وتنظيف مداخل المدينة.",
        detailedDescription: "حكاية مبادرة شبابية جمعت أكثر من 80 متطوعاً لتجميل شوارع قوص وزيادة المساحات الخضراء.",
        status: "PUBLISHED",
        priority: "NORMAL",
        allowJournalistContact: true,
        requestConfidentiality: false,
        assignedJournalistId: journalist2.id,
        submittedAt: new Date("2026-05-20T12:00:00Z"),
        approvedAt: new Date("2026-05-21T09:00:00Z"),
      },
    });

    await prisma.publishedArticle.create({
      data: {
        slug: "qus-youth-green-streets-community-initiative",
        storyId: pubStory4.id,
        journalistId: journalist2.id,
        categoryId: categories["community-initiatives"],
        areaId: areas["qus"],
        title: "مبادرة شبابية لتشجير وتجميل شوارع قوص: كيف تحول الحماس التطوعي إلى نموذج مجتمعي؟",
        subtitle: "أكثر من 80 شاباً وفتاة يزرعون شتلات الظل والنخيل ويعيدون الروح لمداخل مركز قوص",
        summary: "تغطية خاصة لمبادرة شباب قوص التطوعية التي نجحت في تشجير أربعة محاور رئيسية ورفع الوعي البيئي لدى طلاب المدارس.",
        content: `كل صباح جمعة، يجتمع عشرات الشباب من أبناء مركز قوص حاملين شتلات الظل والنخيل وأدوات الطلاء والنظافة، في مشهد يعكس روح الانتماء الصادق لمحافظة قنا.\n\nانطلقت التغطية عبر «وِصال» بعد أن شارك منسقو المبادرة توثيقاً لمراحل عملهم، ليتابع صحفيو المنصة خطوات التنسيق مع مجلس المدينة والأهالي لضمان استدامة ري الأشجار المزروعة.\n\n### استدامة العمل المجتمعي\n\nلم تكتفِ المبادرة بزراعة أكثر من 350 شجرة، بل اعتمدت فكرة «راعي الشجرة» حيث يتولى أصحاب المحال والسكان أمام كل شتلة مسؤولية العناية بها، وهو ما رفع نسبة بقاء الشتلات إلى أكثر من 92%.`,
        featuredImageUrl: "/images/story-youth.jpg",
        status: "PUBLISHED",
        isFeatured: false,
        viewsCount: 219,
        publishedAt: new Date("2026-06-05T11:30:00Z"),
      },
    });

    // --- STORIES WAITING FOR A JOURNALIST (Approved & Anonymized) ---
    const waitStory1 = await prisma.storySubmission.create({
      data: {
        trackingCode: "WSL-QNA-2026-2001",
        citizenId: citizen2.id,
        categoryId: categories["health"],
        areaId: areas["naqada"],
        village: "طوخ",
        relatedLocation: "الوحدة الصحية بقرية طوخ — مركز نقادة",
        title: "تحديات خدمات التأمين الصحي وتوفر الأدوية المزمنة بقرى نقادة",
        publicSummary: "مواطنون في إحدى قرى مركز نقادة يشكون من تكرار نقص بعض أدوية الأمراض المزمنة ومحدودية ساعات صرف التأمين الصحي، مما يضطر كبار السن للانتقال إلى مدينة قنا.",
        detailedDescription: "يعاني العشرات من كبار السن ومرضى السكري والضغط في قرية طوخ والقرى المجاورة بمركز نقادة من اضطرارهم للسفر أسبوعياً لصرف العلاج الشهري. لدينا مستندات وروشتات رسمية تثبت التأخر المتكرر.",
        status: "APPROVED_FOR_DISCOVERY",
        priority: "URGENT",
        allowJournalistContact: true,
        requestConfidentiality: true,
        submittedAt: new Date("2026-06-08T09:00:00Z"),
        approvedAt: new Date("2026-06-08T15:00:00Z"),
      },
    });

    const waitStory2 = await prisma.storySubmission.create({
      data: {
        trackingCode: "WSL-QNA-2026-2002",
        citizenId: citizen1.id,
        categoryId: categories["education"],
        areaId: areas["qift"],
        village: "البراهمة",
        relatedLocation: "مدرسة البراهمة الابتدائية المشتركة",
        title: "احتياج مدرسة في مركز قفط لصيانة المعامل وتطوير فصول الدمج",
        publicSummary: "أولياء أمور في مركز قفط يناشدون تسليط الضوء على حاجة إحدى المدارس الابتدائية لصيانة معمل الحاسب الآلي وتجهيز مسار ميسّر للطلاب من ذوي الهمم.",
        detailedDescription: "تخدم المدرسة أكثر من 700 طالب وطالبة بقرية البراهمة، وتحتاج الفصول المخصصة للدمج إلى تجهيزات تعليمية حديثة وممرات ميسّرة قبل بداية العام الدراسي المقبل.",
        status: "APPROVED_FOR_DISCOVERY",
        priority: "HIGH",
        allowJournalistContact: true,
        requestConfidentiality: false,
        submittedAt: new Date("2026-06-09T11:30:00Z"),
        approvedAt: new Date("2026-06-09T16:00:00Z"),
      },
    });

    const waitStory3 = await prisma.storySubmission.create({
      data: {
        trackingCode: "WSL-QNA-2026-2003",
        citizenId: citizen2.id,
        categoryId: categories["economic"],
        areaId: areas["naqada"],
        village: "الخطارة",
        relatedLocation: "ورش نسيج الفركة اليدوي بمركز نقادة",
        title: "حرفيو نسيج «الفركة» التراثي في نقادة يبحثون عن منافذ تسويق ومعارض دائمة",
        publicSummary: "قصة اقتصادية وتراثية حول صمود ورش النسيج اليدوي (الفركة القنائية) في نقادة، والتحديات التي تواجه الأجيال الشابة في تسويق المنتجات محلياً وعالمياً.",
        detailedDescription: "تعد حرفة الفركة من أعرق الحرف اليدوية في صعيد مصر ومحافظة قنا، لكن ارتفاع أسعار الخيوط وغياب منصة تسويق مباشرة يهددان استمرار العديد من الورش العائلية.",
        status: "APPROVED_FOR_DISCOVERY",
        priority: "NORMAL",
        allowJournalistContact: true,
        requestConfidentiality: false,
        submittedAt: new Date("2026-06-09T14:00:00Z"),
        approvedAt: new Date("2026-06-10T09:00:00Z"),
      },
    });

    const waitStory4 = await prisma.storySubmission.create({
      data: {
        trackingCode: "WSL-QNA-2026-2004",
        citizenId: citizen1.id,
        categoryId: categories["social"],
        areaId: areas["dishna"],
        village: "فاو قبلي",
        relatedLocation: "خط مياه الشرب الرئيسي بقرية فاو قبلي",
        title: "انقطاع متكرر لمياه الشرب في أطراف قرية بمركز دشنا خلال ساعات الذروة",
        publicSummary: "شكوى موثقة من أهالي إحدى القرى التابعة لمركز دشنا حول ضعف ضغط مياه الشرب في الأدوار العليا والمناطق الطرفية مع ارتفاع درجات الحرارة.",
        detailedDescription: "يعاني سكان المنطقة الشرقية بفاو قبلي من ضعف شديد في ضغط المياه منذ ثلاثة أسابيع، وتقدم الأهالي بعدة طلبات لصيانة خط التغذية الرئيسي.",
        status: "APPROVED_FOR_DISCOVERY",
        priority: "HIGH",
        allowJournalistContact: true,
        requestConfidentiality: false,
        submittedAt: new Date("2026-06-10T08:00:00Z"),
        approvedAt: new Date("2026-06-10T10:30:00Z"),
      },
    });

    // --- ACTIVE INVESTIGATION (Assigned to Ahmed + active conversation!) ---
    const activeStory = await prisma.storySubmission.create({
      data: {
        trackingCode: "WSL-QNA-2026-2005",
        citizenId: citizen1.id,
        categoryId: categories["social"],
        areaId: areas["qena"],
        village: "دندرة",
        relatedLocation: "طريق دندرة — كوبري المعبد السياحي",
        title: "تطوير إنارة طريق معبد دندرة وتأمين عبور المشاة والزوار",
        publicSummary: "مقترح مجتمعي من أهالي دندرة لرفع كفاءة أعمدة الإنارة واللوحات الإرشادية على الطريق المؤدي لمعبد دندرة التاريخي.",
        detailedDescription: "يشهد طريق دندرة حركة يومية كبيرة من الأهالي والأفواج السياحية، ويحتاج قطاع بطول 2 كيلومتر إلى استبدال كشافات الإنارة وإنشاء مطبات تهدئة قياسية أمام المدارس.",
        status: "IN_INVESTIGATION",
        priority: "HIGH",
        allowJournalistContact: true,
        requestConfidentiality: false,
        assignedJournalistId: journalist1.id,
        submittedAt: new Date("2026-06-06T10:00:00Z"),
        approvedAt: new Date("2026-06-06T14:00:00Z"),
      },
    });

    // --- SUBMITTED / PENDING MODERATION STORY (For Admin Moderation Queue) ---
    await prisma.storySubmission.create({
      data: {
        trackingCode: "WSL-QNA-2026-2006",
        citizenId: citizen1.id,
        categoryId: categories["sports"],
        areaId: areas["abu-tesht"],
        village: "القارة",
        relatedLocation: "مركز شباب القارة بأبوتشت",
        title: "مناشدة لاستكمال إنارة الملعب الخماسي بمركز شباب في أبوتشت",
        publicSummary: "شباب إحدى قرى مركز أبوتشت يطالبون باستكمال تجهيز الملعب الخماسي لخدمة الدورات الرمضانية والناشئين.",
        detailedDescription: "يخدم مركز شباب القارة أكثر من 500 شاب وناشئ، والملعب جاهز تقريباً باستثناء شبكة الإنارة الليلية والسياج الواقي.",
        status: "SUBMITTED",
        priority: "NORMAL",
        allowJournalistContact: true,
        requestConfidentiality: false,
        submittedAt: new Date("2026-06-10T12:00:00Z"),
      },
    });

    // --- STORY MATCHES (Intelligent Match Recommendations) ---
    await prisma.storyMatch.createMany({
      data: [
        {
          storyId: waitStory1.id,
          journalistProfileId: jp1.id,
          score: 96,
          reasonsJson: JSON.stringify([
            { code: "CATEGORY_MATCH", weight: 40, ar: "تطابق تام مع تخصص الصحة والخدمات الطبية", en: "Exact match with Health & Medical specialty" },
            { code: "DISTRICT_MATCH", weight: 30, ar: "ضمن نطاق تغطيتك الجغرافية (مركز نقادة)", en: "Within your coverage district (Naqada)" },
            { code: "KEYWORD_MATCH", weight: 16, ar: "تطابق كلمات مفتاحية: تأمين صحي، أدوية، وحدة صحية", en: "Keyword overlap: health insurance, medicine, health unit" },
            { code: "AVAILABILITY", weight: 10, ar: "الصحفي متاح حالياً لاستقبال تحقيقات جديدة", en: "Journalist currently available for investigations" },
          ]),
          status: "RECOMMENDED",
        },
        {
          storyId: waitStory2.id,
          journalistProfileId: jp2.id,
          score: 74,
          reasonsJson: JSON.stringify([
            { code: "CATEGORY_MATCH", weight: 40, ar: "تطابق تام مع تخصص التعليم والمدارس", en: "Exact match with Education specialty" },
            { code: "KEYWORD_MATCH", weight: 24, ar: "تطابق كلمات مفتاحية: مدرسة، فصول، طلاب", en: "Keyword overlap: school, classrooms, students" },
            { code: "AVAILABILITY", weight: 10, ar: "الصحفي متاح حالياً لاستقبال تحقيقات جديدة", en: "Journalist currently available" },
          ]),
          status: "RECOMMENDED",
        },
        {
          storyId: waitStory2.id,
          journalistProfileId: jp1.id,
          score: 52,
          reasonsJson: JSON.stringify([
            { code: "DISTRICT_MATCH", weight: 30, ar: "ضمن نطاق تغطيتك الجغرافية (مركز قفط)", en: "Within your coverage district (Qift)" },
            { code: "PRIORITY_BONUS", weight: 12, ar: "قصة ذات أولوية عالية", en: "High-priority public interest story" },
            { code: "AVAILABILITY", weight: 10, ar: "الصحفي متاح حالياً", en: "Journalist currently available" },
          ]),
          status: "RECOMMENDED",
        },
        {
          storyId: waitStory3.id,
          journalistProfileId: jp3.id,
          score: 72,
          reasonsJson: JSON.stringify([
            { code: "CATEGORY_MATCH", weight: 40, ar: "تطابق تام مع الشأن الاقتصادي", en: "Exact match with Economic specialty" },
            { code: "KEYWORD_MATCH", weight: 22, ar: "تطابق كلمات مفتاحية: فركة نقادة، حرف يدوية، أسواق", en: "Keyword overlap: Naqada crafts, markets" },
            { code: "AVAILABILITY", weight: 10, ar: "الصحفي متاح حالياً", en: "Journalist currently available" },
          ]),
          status: "RECOMMENDED",
        },
        {
          storyId: waitStory4.id,
          journalistProfileId: jp1.id,
          score: 68,
          reasonsJson: JSON.stringify([
            { code: "CATEGORY_MATCH", weight: 40, ar: "تطابق مع القضايا الاجتماعية والمرافق", en: "Matches Social & Community specialty" },
            { code: "KEYWORD_MATCH", weight: 18, ar: "تطابق كلمات مفتاحية: مياه شرب، خدمات", en: "Keyword overlap: drinking water, utilities" },
            { code: "AVAILABILITY", weight: 10, ar: "الصحفي متاح حالياً", en: "Journalist currently available" },
          ]),
          status: "RECOMMENDED",
        },
        {
          storyId: waitStory4.id,
          journalistProfileId: jp2.id,
          score: 48,
          reasonsJson: JSON.stringify([
            { code: "DISTRICT_MATCH", weight: 30, ar: "ضمن نطاق تغطيتك الجغرافية (مركز دشنا)", en: "Within your coverage district (Dishna)" },
            { code: "AVAILABILITY", weight: 10, ar: "الصحفي متاح حالياً", en: "Journalist currently available" },
          ]),
          status: "RECOMMENDED",
        },
      ],
    });

    // --- CONTACT REQUESTS & CONVERSATION ---
    await prisma.contactRequest.create({
      data: {
        storyId: waitStory1.id,
        journalistId: journalist1.id,
        citizenId: citizen2.id,
        message: "تحياتي، أنا الصحفي الموثق أحمد الدندراوي المتخصص في ملف الصحة بقنا. أود الاطلاع على تفاصيل أزمة صرف الأدوية المزمنة بقرية طوخ مع ضمان السرية الكاملة لبياناتكم.",
        status: "PENDING",
      },
    });

    await prisma.contactRequest.create({
      data: {
        storyId: activeStory.id,
        journalistId: journalist1.id,
        citizenId: citizen1.id,
        message: "أهلاً أستاذ محمود، أرغب في متابعة ملف إنارة طريق معبد دندرة والقيام بزيارة ميدانية لتوثيق الموقف.",
        status: "ACCEPTED",
        respondedAt: new Date("2026-06-07T09:00:00Z"),
      },
    });

    const conv = await prisma.conversation.create({
      data: {
        storyId: activeStory.id,
        citizenId: citizen1.id,
        journalistId: journalist1.id,
        status: "ACTIVE",
      },
    });

    await prisma.message.createMany({
      data: [
        {
          conversationId: conv.id,
          senderId: journalist1.id,
          content: "مرحباً أستاذ محمود، شكراً لقبول طلب التواصل عبر منصة وِصال. هل يمكنكم مشاركة أبرز النقاط التي تحتاج لتدعيم الإنارة على طريق معبد دندرة؟",
          messageType: "TEXT",
          readAt: new Date("2026-06-07T10:15:00Z"),
        },
        {
          conversationId: conv.id,
          senderId: citizen1.id,
          content: "أهلاً بك أستاذ أحمد. القطاع الأكثر إظلاماً يمتد من مدخل القرية الغربي حتى كوبري المعبد، خاصة أمام مدرسة دندرة الإعدادية.",
          messageType: "TEXT",
          readAt: new Date("2026-06-07T11:00:00Z"),
        },
        {
          conversationId: conv.id,
          senderId: journalist1.id,
          content: "ممتاز جداً، أقترح عقد لقاء ميداني قصير لمعاينة الطريق وتصوير النقاط المطلوبة تمهيداً لمخاطبة الوحدة المحلية.",
          messageType: "APPOINTMENT",
          appointmentAt: new Date("2026-06-14T16:30:00Z"),
          appointmentLocation: "مدخل قرية دندرة الرئيسي — بجوار مركز الشباب",
        },
      ],
    });

    // --- NOTIFICATIONS ---
    await prisma.notification.createMany({
      data: [
        {
          userId: journalist1.id,
          type: "NEW_MATCH",
          titleAr: "ترشيح قصة جديدة عالية التطابق (96%)",
          titleEn: "New High-Relevance Story Match (96%)",
          bodyAr: "تم ترشيح قصة صحية عاجلة من مركز نقادة تطابق تخصصك ونطاق تغطيتك.",
          bodyEn: "An urgent health story from Naqada matches your specialty and district coverage.",
          linkUrl: "/dashboard/journalist",
        },
        {
          userId: citizen2.id,
          type: "CONTACT_REQUEST",
          titleAr: "طلب تواصل جديد من صحفي موثق",
          titleEn: "New Contact Request from a Verified Journalist",
          bodyAr: "أرسل الصحفي الموثق أ. أحمد محمود الدندراوي طلب تواصل لمتابعة قصتك بمركز نقادة.",
          bodyEn: "Verified journalist Ahmed El-Dendrawi sent a contact request regarding your Naqada story.",
          linkUrl: "/messages",
        },
        {
          userId: citizen1.id,
          type: "STORY_STATUS",
          titleAr: "قصتك قيد التحقيق الصحفي الآن",
          titleEn: "Your Story is Now Under Investigation",
          bodyAr: "بدأ الصحفي الموثق التحقيق الميداني في ملف تطوير إنارة طريق معبد دندرة.",
          bodyEn: "A verified journalist has started investigating the Dendera road lighting story.",
          linkUrl: "/dashboard/citizen",
        },
      ],
    });

    // --- AUDIT LOG ---
    await prisma.auditLog.create({
      data: {
        actorId: adminUser.id,
        action: "PLATFORM_SEED_INITIALIZED",
        entityType: "SYSTEM",
        detailsJson: JSON.stringify({ governorate: "Qena", centers: 9, categories: 11 }),
      },
    });
  }

  console.log("WESAL seed completed successfully!");
  console.log("Demo accounts:");
  console.log("  Admin:      admin@wesal-qena.eg / Admin@Wesal2026");
  console.log("  Journalist: ahmed.journalist@wesal-qena.eg / Journalist@2026");
  console.log("  Citizen:    citizen@wesal-qena.eg / Citizen@2026");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    if (pool) await pool.end();
  });
