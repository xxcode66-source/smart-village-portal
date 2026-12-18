import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { filterWilayah } from "@/lib/rbac";

export async function GET() {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const wilayah = filterWilayah(admin);
  const tahunIni = new Date().getFullYear();
  const [totalPenduduk, suratMenunggu, pengajuanMenunggu, tagihan, log] = await Promise.all([
    prisma.penduduk.count({ where: { ...wilayah, statusPenduduk: "AKTIF" } }),
    prisma.suratKeluar.count({ where: { statusPengajuan: "DIAJUKAN_WARGA", ...(Object.keys(wilayah).length ? { pemohon: wilayah } : {}) } }),
    prisma.pengajuanPerubahanData.count({ where: { status: "PENDING", ...(Object.keys(wilayah).length ? { penduduk: wilayah } : {}) } }),
    prisma.pbbTagihan.findMany({ where: { sppt: wilayah }, select: { tahun: true, nominalPajak: true, statusBayar: true } }),
    admin.role === "SUPER_ADMIN" ? prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 15 }) : Promise.resolve([]),
  ]);
  const perTahun = Array.from({ length: tahunIni - 2019 + 1 }, (_, i) => 2019 + i).map((tahun) => {
    const rows = tagihan.filter((t) => t.tahun === tahun);
    return { tahun, target: rows.reduce((a, t) => a + t.nominalPajak, 0), realisasi: rows.filter((t) => t.statusBayar === "LUNAS").reduce((a, t) => a + t.nominalPajak, 0) };
  });
  const tunggakan = tagihan.filter((t) => t.statusBayar === "BELUM_BAYAR").reduce((a, t) => a + t.nominalPajak, 0);
  return NextResponse.json({ nama: admin.nama, role: admin.role, wilayah, totalPenduduk, suratMenunggu, pengajuanMenunggu, perTahun, tunggakan, log });
}
