import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { filterWilayah, catatLog } from "@/lib/rbac";
import { KOLOM_PENDUDUK, buatCsv } from "@/lib/csv";

// Export CSV penduduk — HANYA wilayah akses si pengunduh (filter server sama
// seperti daftar penduduk). NIK penuh hanya keluar lewat gerbang perangkat desa.
export async function GET() {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const penduduk = await prisma.penduduk.findMany({
    where: filterWilayah(admin),
    orderBy: [{ dusun: "asc" }, { rw: "asc" }, { rt: "asc" }, { namaLengkap: "asc" }],
    take: 10000,
  });
  const csv = buatCsv(
    KOLOM_PENDUDUK,
    penduduk.map((p) => [
      p.nik, p.noKk, p.namaLengkap, p.tempatLahir,
      p.tanggalLahir.toISOString().slice(0, 10), p.jenisKelamin, p.agama,
      p.pendidikan, p.pekerjaan, p.statusPerkawinan, p.hubunganKeluarga,
      p.namaAyah, p.namaIbu, p.dusun, p.rw, p.rt, p.alamatLengkap,
    ]),
  );
  await catatLog(admin.nama, "Export CSV penduduk", "penduduk", `${penduduk.length} baris`, admin.userId);
  const tanggal = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="penduduk-kasomalang-kulon-${tanggal}.csv"`,
    },
  });
}
