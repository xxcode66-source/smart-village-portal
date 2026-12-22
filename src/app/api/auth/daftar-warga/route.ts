import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { buatSesi } from "@/lib/auth";
import { batasi, responsTerlaluBanyak } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const { nik, tanggalLahir, noHp, password } = await req.json().catch(() => ({}));
  if (!/^\d{16}$/.test(String(nik ?? ""))) return NextResponse.json({ error: "NIK harus 16 digit angka." }, { status: 400 });
  if (!tanggalLahir || !noHp || !password || String(password).length < 6) {
    return NextResponse.json({ error: "Tanggal lahir, No. HP, dan password (min. 6 karakter) wajib diisi." }, { status: 400 });
  }
  const batas = batasi(req, "daftar-warga", String(nik), { maksPerIp: 10, maksPerIdentifier: 5, jendelaMenit: 60 });
  if (!batas.boleh) return responsTerlaluBanyak(batas.tungguDetik);
  const penduduk = await prisma.penduduk.findUnique({ where: { nik: String(nik) } });
  // Pesan generik: jangan bocorkan apakah NIK terdaftar atau tanggalnya yang salah.
  const tgl = penduduk ? penduduk.tanggalLahir.toISOString().slice(0, 10) : null;
  if (!penduduk || penduduk.statusPenduduk !== "AKTIF" || tgl !== String(tanggalLahir)) {
    return NextResponse.json({ error: "Data tidak cocok dengan data kependudukan desa. Periksa NIK dan tanggal lahir, atau hubungi perangkat desa." }, { status: 400 });
  }
  const ada = await prisma.akunWarga.findUnique({ where: { nik: penduduk.nik } });
  if (ada) return NextResponse.json({ error: "NIK ini sudah terdaftar. Silakan login, atau minta reset password ke perangkat desa." }, { status: 409 });
  const hp = String(noHp).replace(/[^\d+]/g, "");
  if (hp.replace(/\D/g, "").length < 9 || hp.length > 20) return NextResponse.json({ error: "Nomor HP tidak valid." }, { status: 400 });
  await prisma.akunWarga.create({ data: { nik: penduduk.nik, noHp: hp, passwordHash: await bcrypt.hash(String(password), 10) } });
  await buatSesi({ tipe: "warga", nik: penduduk.nik, nama: penduduk.namaLengkap });
  return NextResponse.json({ ok: true, nama: penduduk.namaLengkap });
}
