import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { catatLog } from "@/lib/rbac";

// v10: antrean permintaan reset password warga.
// Daftar terlihat SUPER_ADMIN/KADES; menetapkan password baru hanya
// SUPER_ADMIN (konsisten dengan reset-warga yang sudah ada).
export async function GET() {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!["SUPER_ADMIN", "KADES"].includes(admin.role))
    return NextResponse.json({ error: "Antrean reset password hanya untuk Super Admin/Kades." }, { status: 403 });
  const daftar = await prisma.permintaanResetPassword.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
  });
  const penduduk = await prisma.penduduk.findMany({
    where: { nik: { in: [...new Set(daftar.map((d) => d.nik))] } },
    select: { nik: true, namaLengkap: true, dusun: true, rw: true, rt: true },
  });
  const peta = new Map(penduduk.map((p) => [p.nik, p]));
  return NextResponse.json({
    daftar: daftar.map((d) => ({ ...d, penduduk: peta.get(d.nik) ?? null })),
    menunggu: daftar.filter((d) => d.status === "MENUNGGU").length,
    role: admin.role,
  });
}

export async function PATCH(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (admin.role !== "SUPER_ADMIN")
    return NextResponse.json({ error: "Menetapkan password baru warga hanya Super Admin." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const permintaan = await prisma.permintaanResetPassword.findUnique({ where: { id: Number(b.id) } });
  if (!permintaan) return NextResponse.json({ error: "Permintaan tidak ditemukan." }, { status: 404 });
  if (permintaan.status !== "MENUNGGU")
    return NextResponse.json({ error: `Permintaan ini sudah diputuskan (${permintaan.status}).` }, { status: 409 });

  const aksi = String(b.aksi ?? "");
  if (aksi === "TOLAK") {
    const alasan = String(b.alasan ?? "").trim().slice(0, 1000);
    if (alasan.length < 3)
      return NextResponse.json({ error: "Menolak permintaan reset wajib pakai alasan." }, { status: 400 });
    await prisma.permintaanResetPassword.update({
      where: { id: permintaan.id },
      data: { status: "DITOLAK", catatanAdmin: alasan, diputuskanOleh: admin.nama, diputuskanPada: new Date() },
    });
    await catatLog(admin.nama, "Tolak permintaan reset password", "auth", permintaan.nik, admin.userId);
    return NextResponse.json({ ok: true });
  }
  if (aksi !== "SELESAI") return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  const passwordBaru = String(b.passwordBaru ?? "");
  if (passwordBaru.length < 6)
    return NextResponse.json({ error: "Password baru minimal 6 karakter." }, { status: 400 });
  const akun = await prisma.akunWarga.findUnique({ where: { nik: permintaan.nik } });
  if (!akun || akun.status !== "AKTIF")
    return NextResponse.json({ error: "Akun warga tidak aktif/tidak ditemukan." }, { status: 409 });
  await prisma.akunWarga.update({
    where: { nik: akun.nik },
    data: { passwordHash: await bcrypt.hash(passwordBaru, 10) },
  });
  await prisma.permintaanResetPassword.update({
    where: { id: permintaan.id },
    data: { status: "SELESAI", diputuskanOleh: admin.nama, diputuskanPada: new Date() },
  });
  await catatLog(admin.nama, "Reset password warga (antrean lupa password)", "auth", akun.nik, admin.userId);
  return NextResponse.json({ ok: true });
}
