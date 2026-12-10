# WESAL | وِصال — Production Deployment & Operations Guide

## 1. Switching from Local SQLite to Production PostgreSQL

WESAL ships with `docker-compose.yml` for PostgreSQL 16 and an automated provider switcher:

```bash
# 1. Start PostgreSQL (or point DATABASE_URL to your managed PostgreSQL instance)
docker compose up -d

# 2. Switch Prisma provider to PostgreSQL
npm run db:use:postgres

# 3. Update .env with your PostgreSQL connection string:
# DATABASE_URL="postgresql://wesal:wesal_change_me_in_prod@localhost:5432/wesal_prod?schema=public"

# 4. Generate Prisma Client, apply migrations, and seed Qena base data
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

---

## 2. Required Production Environment Variables

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical HTTPS domain (e.g. `https://wesal-qena.eg`) |
| `DATABASE_URL` | Yes | PostgreSQL connection URL |
| `SESSION_SECRET` | Yes | High-entropy 64+ character random secret |
| `COOKIE_SECURE` | Yes (`true`) | Ensures HttpOnly session cookies require HTTPS |
| `UPLOAD_STORAGE_DIR` | Yes | Persistent non-public volume path (e.g. `/var/wesal/uploads`) |
| `MAX_UPLOAD_SIZE_MB` | Optional | Default `15` MB |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Recommended | Transactional email for verification & password resets |
| `PAYMOB_SECRET_KEY` | For Paid Plans | Paymob Intention API v1 secret key (`egy_sk_...`) |
| `PAYMOB_PUBLIC_KEY` | For Paid Plans | Paymob public key (`egy_pk_...`) |
| `PAYMOB_INTEGRATION_ID` | For Paid Plans | Numeric Egyptian integration ID (Card / Meeza / Wallet) |
| `PAYMOB_HMAC_SECRET` | For Paid Plans | Paymob webhook HMAC-SHA512 secret for cryptographic confirmation |

---

## 3. Activating Egyptian Payments (Paymob)

1. Create a Paymob Egypt merchant account and obtain your **Secret Key**, **Public Key**, **Integration ID**, and **HMAC Secret**.
2. Set the Paymob webhook callback URL in your Paymob dashboard to:
   `https://<your-domain>/api/payments/webhook`
3. Set the Paymob environment variables above and restart the server.
4. Until configured, WESAL honestly records checkout requests as `PENDING_CONFIGURATION` and **never** fabricates a paid transaction.

---

## 4. Security Hardening Checklist

- **Private Document Storage**: Never serve `UPLOAD_STORAGE_DIR` statically from Nginx/CDN. All uploads (citizen evidence, journalist syndicate cards) must be served strictly through `/api/files/[id]`, which enforces session + ownership/RBAC checks.
- **Reverse Proxy**: Place Next.js behind Nginx/Caddy/Cloudflare with TLS 1.3, HSTS, and request body limits matching `MAX_UPLOAD_SIZE_MB`.
- **Rate Limiting**: Built-in route rate limiters protect login, registration, story submission, uploads, messaging, contact forms, and reports. For multi-instance horizontal scaling, replace the in-memory bucket in `src/lib/security.ts` with Redis.
- **Audit Logs & Backups**: Schedule daily `pg_dump` backups and retain `AuditLog` / `ModerationAction` tables for editorial accountability.

---

## 5. Production Build & Start

```bash
npm run typecheck
npm run build
npm run start
```
