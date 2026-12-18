import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibWarga } from "@/lib/auth";

// Dashboard mandiri warga: HANYA data NIK-nya sendiri (dari sesi, bukan parameter).
export async function GET() {
  const warga = await wajibWarga();
  if (!warga) return NextResponse.json({ error: "Login warga dulu." }, { status: 401 });
  const penduduk = await prisma.penduduk.findUnique({ where: { nik: warga.nik } });
  if (!penduduk) return NextResponse.json({ error: "Data penduduk tidak ditemukan." }, { status: 404 });
  const [anggotaKk, bansos, kepemilikan, surat, pengajuan] = await Promise.all([
    prisma.penduduk.findMany({ where: { noKk: penduduk.noKk }, select: { nik: true, namaLengkap: true, hubunganKeluarga: true, tanggalLahir: true }, orderBy: { tanggalLahir: "asc" } }),
    prisma.bansosWarga.findMany({ where: { nik: warga.nik } }),
    prisma.pbbKepemilikan.findMany({ where: { nikPemilik: warga.nik }, include: { sppt: { include: { tagihan: { orderBy: { tahun: "asc" } } } } } }),
    prisma.suratKeluar.findMany({ where: { nikPemohon: warga.nik }, orderBy: { createdAt: "desc" } }),
    prisma.pengajuanPerubahanData.findMany({ where: { nik: warga.nik }, orderBy: { createdAt: "desc" } }),
  ]);
  return NextResponse.json({ penduduk, anggotaKk, bansos, kepemilikan, surat, pengajuan });
}
