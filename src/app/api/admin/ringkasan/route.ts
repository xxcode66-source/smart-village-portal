import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { filterWilayah } from "@/lib/rbac";

export async function GET() {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const wilayah = filterWilayah(admin);
  const tahunIni = new Date().getFullYear();
  const [
    totalPenduduk, totalKkRows, suratMenunggu, pengajuanMenunggu, tagihan, log,
    setoranMenunggu, produkPending, laporanBaru, beritaTotal, produkTotal,
    perDusun, jadwalTerdekat, bansosAktif, suratTotal,
  ] = await Promise.all([
    prisma.penduduk.count({ where: { ...wilayah, statusPenduduk: "AKTIF" } }),
    prisma.penduduk.findMany({ where: { ...wilayah, statusPenduduk: "AKTIF" }, distinct: ["noKk"], select: { noKk: true } }),
    prisma.suratKeluar.count({ where: { statusPengajuan: "DIAJUKAN_WARGA", ...(Object.keys(wilayah).length ? { pemohon: wilayah } : {}) } }),
    prisma.pengajuanPerubahanData.count({ where: { status: "PENDING", ...(Object.keys(wilayah).length ? { penduduk: wilayah } : {}) } }),
    prisma.pbbTagihan.findMany({ where: { sppt: wilayah }, select: { tahun: true, nominalPajak: true, statusBayar: true } }),
    admin.role === "SUPER_ADMIN" ? prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 15 }) : Promise.resolve([]),
    prisma.pbbSetoran.count({ where: { status: { in: ["MENUNGGU_RT", "MENUNGGU_DESA"] } } }),
    prisma.produkUmkm.count({ where: { status: "PENDING" } }),
    prisma.laporanWarga.count({ where: { status: "BARU" } }),
    prisma.beritaDesa.count({ where: { isPublik: true } }),
    prisma.produkUmkm.count({ where: { status: "DISETUJUI" } }),
    prisma.penduduk.groupBy({ by: ["dusun"], where: { ...wilayah, statusPenduduk: "AKTIF" }, _count: { _all: true }, orderBy: { dusun: "asc" } }),
    prisma.jadwalDesa.findMany({ where: { tanggalMulai: { gte: new Date(Date.now() - 864e5) } }, orderBy: { tanggalMulai: "asc" }, take: 4 }),
    prisma.bansosWarga.count({ where: { statusAktif: true, ...(Object.keys(wilayah).length ? { penduduk: wilayah } : {}) } }),
    prisma.suratKeluar.count(),
  ]);
  const perTahun = Array.from({ length: tahunIni - 2019 + 1 }, (_, i) => 2019 + i).map((tahun) => {
    const rows = tagihan.filter((t) => t.tahun === tahun);
    return { tahun, target: rows.reduce((a, t) => a + t.nominalPajak, 0), realisasi: rows.filter((t) => t.statusBayar === "LUNAS").reduce((a, t) => a + t.nominalPajak, 0) };
  });
  const tunggakan = tagihan.filter((t) => t.statusBayar === "BELUM_BAYAR").reduce((a, t) => a + t.nominalPajak, 0);
  const tahunRows = tagihan.filter((t) => t.tahun === tahunIni);
  const persenPbbTahunIni = tahunRows.length
    ? Math.round((tahunRows.filter((t) => t.statusBayar === "LUNAS").reduce((a, t) => a + t.nominalPajak, 0) /
        Math.max(1, tahunRows.reduce((a, t) => a + t.nominalPajak, 0))) * 100)
    : 0;
  return NextResponse.json({
    nama: admin.nama, role: admin.role, wilayah, totalPenduduk, totalKk: totalKkRows.length,
    suratMenunggu, pengajuanMenunggu, perTahun, tunggakan, log,
    setoranMenunggu, produkPending, laporanBaru, beritaTotal, produkTotal,
    perDusun: perDusun.map((d) => ({ dusun: d.dusun, jumlah: d._count._all })),
    jadwalTerdekat, bansosAktif, suratTotal, persenPbbTahunIni, tahunIni,
  });
}
