import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { buatSesi } from "@/lib/auth";
import { batasi, resetBatas, responsTerlaluBanyak } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const { nik, password } = await req.json().catch(() => ({}));
  if (!/^\d{16}$/.test(String(nik ?? "")) || !password) {
    return NextResponse.json({ error: "NIK harus 16 digit dan password wajib diisi." }, { status: 400 });
  }
  const batas = batasi(req, "login-warga", String(nik), { maksPerIp: 30, maksPerIdentifier: 10, jendelaMenit: 15 });
  if (!batas.boleh) return responsTerlaluBanyak(batas.tungguDetik);
  const akun = await prisma.akunWarga.findUnique({ where: { nik: String(nik) }, include: { penduduk: true } });
  if (!akun || !(await bcrypt.compare(String(password), akun.passwordHash))) {
    return NextResponse.json({ error: "NIK atau password salah. Belum punya akun? Daftar dulu." }, { status: 401 });
  }
  if (akun.status === "MENUNGGU")
    return NextResponse.json(
      { error: `Akun Anda masih menunggu acc perangkat desa (${akun.penduduk.dusun} RT ${akun.penduduk.rt}/RW ${akun.penduduk.rw}). Tunggu kabar lewat nomor HP terdaftar, atau tanyakan ke RT/perangkat desa.` },
      { status: 403 },
    );
  if (akun.status === "DITOLAK")
    return NextResponse.json(
      { error: `Pendaftaran akun Anda ditolak perangkat desa${akun.catatanAdmin ? `: ${akun.catatanAdmin}` : "."} Perbaiki datanya lalu daftar ulang, atau hubungi perangkat desa.` },
      { status: 403 },
    );
  if (akun.penduduk.statusPenduduk === "MENINGGAL")
    return NextResponse.json({ error: "Akun ini tercatat atas nama warga yang sudah meninggal. Keluarga silakan hubungi perangkat desa." }, { status: 403 });
  resetBatas(req, "login-warga", String(nik));
  await buatSesi({ tipe: "warga", nik: akun.nik, nama: akun.penduduk.namaLengkap });
  return NextResponse.json({ ok: true, nama: akun.penduduk.namaLengkap });
}
