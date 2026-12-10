import fs from "fs";
import path from "path";

const target = process.argv[2];
if (!["sqlite", "postgresql"].includes(target)) {
  console.error("Usage: node scripts/switch-db-provider.mjs <sqlite|postgresql>");
  process.exit(1);
}

const schemaPath = path.join(process.cwd(), "prisma", "schema.prisma");
let schema = fs.readFileSync(schemaPath, "utf-8");

schema = schema.replace(
  /provider\s*=\s*"(sqlite|postgresql)"/,
  `provider = "${target}"`
);

fs.writeFileSync(schemaPath, schema, "utf-8");
console.log(`Updated prisma/schema.prisma datasource provider to "${target}".`);
console.log("Next steps:");
if (target === "postgresql") {
  console.log('1. Set DATABASE_URL="postgresql://user:pass@host:5432/wesal_prod?schema=public" in .env');
  console.log("2. Run: npx prisma generate && npx prisma migrate deploy && npm run db:seed");
} else {
  console.log('1. Set DATABASE_URL="file:./dev.db" in .env');
  console.log("2. Run: npx prisma generate && npx prisma db push && npm run db:seed");
}
