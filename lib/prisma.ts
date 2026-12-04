import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL não foi configurada.");
}

const databaseCa = process.env.DATABASE_SSL_CA?.trim();
const connectionUrl = new URL(process.env.DATABASE_URL);

if (databaseCa) {
  // node-postgres replaces the explicit TLS settings when these appear in the URL.
  connectionUrl.searchParams.delete("sslmode");
  connectionUrl.searchParams.delete("sslrootcert");
}

const adapter = new PrismaPg({
  connectionString: connectionUrl.href,
  ssl: databaseCa ? { ca: databaseCa, rejectUnauthorized: true } : undefined,
});

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
