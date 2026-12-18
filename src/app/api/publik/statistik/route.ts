import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Statistik AGREGAT saja untuk portal publik — tidak ada data per orang.
export async function GET() {
  try {
    const tahunIni = new Date().getFullYear();
    const [totalPenduduk, totalKk, laki, perempuan, tagihanTahunIni, jadwal] = await Promise.all([
      prisma.penduduk.count({ where: { statusPenduduk: "AKTIF" } }),
      prisma.penduduk.findMany({ where: { statusPenduduk: "AKTIF" }, distinct: ["noKk"], select: { noKk: true } }),
      prisma.penduduk.count({ where: { statusPenduduk: "AKTIF", jenisKelamin: "Laki-laki" } }),
      prisma.penduduk.count({ where: { statusPenduduk: "AKTIF", jenisKelamin: "Perempuan" } }),
      prisma.pbbTagihan.findMany({ where: { tahun: tahunIni }, select: { nominalPajak: true, statusBayar: true } }),
      prisma.jadwalDesa.findMany({ where: { isPublik: true, tanggalMulai: { gte: new Date(Date.now() - 864e5) } }, orderBy: { tanggalMulai: "asc" }, take: 6 }),
    ]);
    const targetPbb = tagihanTahunIni.reduce((a, t) => a + t.nominalPajak, 0);
    const realisasiPbb = tagihanTahunIni.filter((t) => t.statusBayar === "LUNAS").reduce((a, t) => a + t.nominalPajak, 0);
    return NextResponse.json({ totalPenduduk, totalKk: totalKk.length, laki, perempuan, tahunIni, targetPbb, realisasiPbb, jadwal });
  } catch {
    return NextResponse.json({ error: "Database belum terhubung. Nyalakan MySQL XAMPP lalu jalankan migrasi + seed (lihat README)." }, { status: 503 });
  }
}
