import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { dalamWilayah } from "@/lib/rbac";

// Citizen 360°: biodata + KK + surat + PBB multi-NOP + bansos + log perubahan.
export async function GET(_req: Request, { params }: { params: Promise<{ nik: string }> }) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const { nik } = await params;
  const penduduk = await prisma.penduduk.findUnique({ where: { nik } });
  if (!penduduk) return NextResponse.json({ error: "Penduduk tidak ditemukan." }, { status: 404 });
  if (!dalamWilayah(admin, penduduk)) return NextResponse.json({ error: "Di luar wilayah akses Anda." }, { status: 403 });

  const [anggotaKk, bansos, kepemilikan, surat, pengajuan] = await Promise.all([
    prisma.penduduk.findMany({ where: { noKk: penduduk.noKk }, orderBy: { tanggalLahir: "asc" } }),
    prisma.bansosWarga.findMany({ where: { nik }, orderBy: { tahunMulai: "desc" } }),
    prisma.pbbKepemilikan.findMany({ where: { nikPemilik: nik }, include: { sppt: { include: { tagihan: { orderBy: { tahun: "asc" } } } } } }),
    prisma.suratKeluar.findMany({ where: { nikPemohon: nik }, orderBy: { createdAt: "desc" } }),
    prisma.pengajuanPerubahanData.findMany({ where: { nik }, orderBy: { createdAt: "desc" } }),
  ]);
  return NextResponse.json({ penduduk, anggotaKk, bansos, kepemilikan, surat, pengajuan });
}
