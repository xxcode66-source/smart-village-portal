import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Cek cepat: aplikasi jalan? Database nyambung? (demo SQLite atau MySQL XAMPP)
// Buka http://localhost:3000/api/health — sengaja tidak menampilkan
// DATABASE_URL/kredensial apa pun, hanya status.
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, aplikasi: "jalan", database: "terhubung" });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        aplikasi: "jalan",
        database: "belum terhubung",
        saran: "Mode demo: jalankan npm run demo. Mode XAMPP: nyalakan MySQL, pastikan DATABASE_URL di .env benar, lalu npx prisma migrate dev dan npx prisma db seed.",
      },
      { status: 503 },
    );
  }
}
