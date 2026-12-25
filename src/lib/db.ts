import dns from "dns";
import net from "net";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";

// Prefer IPv4 first and raise Node's Happy Eyeballs attempt timeout above 250ms
// so dual-stack Neon endpoints don't abort valid IPv4 connects on higher-RTT links.
dns.setDefaultResultOrder("ipv4first");
net.setDefaultAutoSelectFamilyAttemptTimeout?.(5000);

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: Pool | undefined;
};

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  const logLevels: ("error" | "warn")[] =
    process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"];

  if (!connectionString) {
    return new PrismaClient({ log: logLevels });
  }

  const pool =
    globalForPrisma.pgPool ??
    new Pool({
      connectionString,
      max: 8,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 20000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10000,
    });

  if (!globalForPrisma.pgPool) {
    pool.on("error", (err) => {
      console.error("Unexpected idle Neon Postgres pool error:", err.message);
    });
    attachDatabasePool(pool);
    globalForPrisma.pgPool = pool;
  }

  const adapter = new PrismaPg(pool);
  return new PrismaClient({
    adapter,
    log: logLevels,
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (!globalForPrisma.prisma) {
  globalForPrisma.prisma = prisma;
}
