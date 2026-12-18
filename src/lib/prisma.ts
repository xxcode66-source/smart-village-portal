import { PrismaClient } from "@prisma/client";
import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";

// Mode demo ONLINE (serverless, mis. Vercel): filesystem aplikasi read-only,
// hanya /tmp yang bisa ditulis. Database contoh SQLite yang ikut ter-bundle
// (prisma/demo.db, hasil seed saat build) disalin sekali ke /tmp, lalu
// Prisma diarahkan ke sana. Data contoh saja — perubahan bisa reset saat
// instance serverless berganti. Jalur data asli tetap MySQL/XAMPP.
function siapkanDemoOnline() {
  const url = process.env.DATABASE_URL ?? "";
  const mauDemoOnline =
    process.env.SMART_VILLAGE_DEMO_ONLINE === "1" ||
    url.startsWith("file:/tmp/") ||
    // Di Vercel tanpa DATABASE_URL MySQL = deployment demo data contoh.
    (process.env.VERCEL === "1" && (!url || url.startsWith("file:")));
  if (!mauDemoOnline) return;
  const tujuan = "/tmp/smart-village-demo.db";
  if (!existsSync(tujuan)) {
    const sumber = join(process.cwd(), "prisma", "demo.db");
    if (existsSync(sumber)) copyFileSync(sumber, tujuan);
  }
  process.env.DATABASE_URL = `file:${tujuan}`;
}

siapkanDemoOnline();

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
