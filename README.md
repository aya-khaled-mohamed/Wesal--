# WESAL | وِصال — من الحكاية إلى الخبر

**WESAL (وِصال)** is a full-stack digital local journalism connection platform built exclusively for **Qena Governorate, Egypt**, connecting citizens and story owners safely with admin-verified local journalists to turn real local stories into credible investigations.

---

## Key Features & Modules

- **Qena Governorate Visual Identity**: Inspired by the official new Qena Governorate arched emblem (Petrol Teal `#087681`, Deep Turquoise `#087F83`, Palm Green `#168B54`, Sandy Gold `#C9A66B`, Warm Orange `#F5A23A`, Warm Ivory `#F8F5ED`, Dark Charcoal `#253638`).
- **Full Bilingual Support**: Arabic RTL (`dir="rtl"`) primary interface + English LTR (`dir="ltr"`) switcher across navigation, forms, dashboards, errors, and notifications. User-generated Arabic stories are never auto-translated.
- **Complete 14-Page Interactive Ecosystem**:
  1. Editorial Homepage (`/`) with live database statistics, Dendera hero, dual CTAs, WESAL-only published stories, anonymized waiting stories, and interactive Qena Governorate map.
  2. Interactive 9-Step How WESAL Works (`/how-it-works`).
  3. 4-Step Story Submission Wizard (`/submit-story`) with draft saving, preview, private multi-file uploads, confidentiality controls, and unique `WSL-QNA-YYYY-XXXXXX` tracking IDs.
  4. Journalist Registration & Private Credential Onboarding (`/journalists/register`) — verification is 100% free and strictly admin-reviewed.
  5. Verified Journalist Dashboard (`/dashboard/journalist`) with live KPIs, Intelligent Matching leads, Active Investigations, WESAL Article Publishing Studio, Saved Stories, Profile & Beats editor.
  6. Citizen Dashboard (`/dashboard/citizen`) with step-by-step progress tracking, draft editing, additional document uploads, contact request approvals, privacy settings, JSON data export, and account deletion.
  7. Published Stories (`/stories` & `/stories/[slug]`) — **strictly** WESAL-verified investigations only (never scraped or external news), complete with verified chronological updates.
  8. Stories Waiting for Journalists (`/waiting-stories` & `/waiting-stories/[id]`) — anonymized leads with transparent matching explanations and contact request workflow.
  9. Verified Journalist Directory (`/journalists` & `/journalists/[id]`) — searchable by Qena center and specialty, protecting personal contact details.
  10. Secure Messaging & Communication Center (`/messages`) — contact request accept/decline, encrypted chat, appointment scheduling, private file sharing, block & abuse reporting.
  11. Subscriptions & Egyptian Payments (`/subscriptions`) — separate Citizen & Journalist plans configurable by admins, backed by modular **Paymob Intention API v1** integration with HMAC-SHA512 webhook verification (never simulates fake successful payments).
  12. About WESAL (`/about`) — vision, mission, editorial independence charter, verification standards, and team.
  13. Contact, Support, FAQ & Reporting (`/contact`, `/privacy`, `/terms`).
  14. 16-Module Admin Control Center (`/dashboard/admin`) with RBAC (`ADMIN` / `MODERATOR`).
- **Intelligent Story Matching Engine** (`src/lib/matching.ts`): Transparent weighted matching across specialty, all 9 Qena centers, villages, keywords, workload availability, and editorial priority with explicit Arabic & English explanations.
- **Qena Geographical System**: All 9 official Qena Governorate centers (قنا، قوص، نقادة، قفط، دشنا، نجع حمادي، أبوتشت، فرشوط، الوقف) + villages hierarchy + privacy-safe interactive SVG map.

---

## Architecture & Database Note

- **Stack**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Framer Motion, Prisma ORM, Zod, bcryptjs.
- **Database Strategy**:
  - The Prisma schema (`prisma/schema.prisma`) models all 26 relational entities with PKs, FKs, cascade rules, and composite indexes, and is written to run seamlessly on **both PostgreSQL (production)** and **SQLite (zero-config local development)**.
  - Local default uses SQLite (`DATABASE_URL="file:./dev.db"`) so the platform installs, migrates, seeds, and runs immediately even on Windows machines without PostgreSQL or Docker installed.
  - Switching to PostgreSQL in production takes a single command (`npm run db:use:postgres`) alongside the included `docker-compose.yml` (PostgreSQL 16).

---

## Installation & Quick Start

### 1. Install Dependencies
```bash
npm install
```
*(On npm v11+, if install scripts require approval for Prisma engines, run `npm rebuild @prisma/engines prisma @prisma/client esbuild`.)*

### 2. Configure Environment
Copy `.env.example` to `.env` and update secrets as needed:
```bash
cp .env.example .env
```

### 3. Setup Database & Seed Initial Qena Data
```bash
npx prisma generate
npx prisma db push
npm run db:seed
```

### 4. Start the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## Seeded Test Accounts

| Role | Email | Password |
|---|---|---|
| **Administrator** | `admin@wesal-qena.eg` | `Admin@Wesal2026` |
| **Moderator** | `moderator@wesal-qena.eg` | `Admin@Wesal2026` |
| **Verified Journalist (Health & Qena/Naqada)** | `ahmed.journalist@wesal-qena.eg` | `Journalist@2026` |
| **Verified Journalist (Education & Youth)** | `nadia.journalist@wesal-qena.eg` | `Journalist@2026` |
| **Verified Journalist (Environment & Economy)** | `khaled.journalist@wesal-qena.eg` | `Journalist@2026` |
| **Pending Verification Journalist** | `pending.journalist@wesal-qena.eg` | `Journalist@2026` |
| **Citizen / Story Owner** | `citizen@wesal-qena.eg` | `Citizen@2026` |

---

## Running End-to-End Automated Verification

Start the server (`npm run dev` or `npm run start`), then in another terminal run:
```bash
npm run test:e2e
```
This runs full automated checks across registration, RBAC, journalist verification gating, privacy sanitization, story submission, admin moderation, intelligent matching, contact requests, internal messaging, WESAL-only article publishing, Paymob honest checkout behavior, data export, and all public routes.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for PostgreSQL migration, Paymob live activation, SMTP configuration, and production deployment instructions.
