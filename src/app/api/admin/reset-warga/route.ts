import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { catatLog } from "@/lib/rbac";

// Reset password akun warga — SUPER_ADMIN saja (sesuai brief).
export async function POST(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (admin.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Reset password warga hanya Super Admin." }, { status: 403 });
  const { nik, passwordBaru } = await req.json().catch(() => ({}));
  if (!/^\d{16}$/.test(String(nik ?? "")) || String(passwordBaru ?? "").length < 6) {
    return NextResponse.json({ error: "NIK 16 digit dan password baru min. 6 karakter wajib." }, { status: 400 });
  }
  const akun = await prisma.akunWarga.findUnique({ where: { nik: String(nik) } });
  if (!akun) return NextResponse.json({ error: "Warga ini belum punya akun portal." }, { status: 404 });
  await prisma.akunWarga.update({ where: { nik: akun.nik }, data: { passwordHash: await bcrypt.hash(String(passwordBaru), 10) } });
  await catatLog(admin.nama, "Reset password warga", "auth", akun.nik, admin.userId);
  return NextResponse.json({ ok: true });
}
