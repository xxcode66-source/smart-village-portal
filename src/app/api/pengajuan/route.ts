import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ambilSesi, wajibAdmin } from "@/lib/auth";
import { filterWilayah, dalamWilayah, catatLog } from "@/lib/rbac";

// Field yang boleh diubah lewat pengajuan (whitelist — NIK/KK tidak bisa diubah warga).
const FIELD_OK = ["namaLengkap", "pekerjaan", "pendidikan", "statusPerkawinan", "alamatLengkap", "dusun", "rw", "rt"] as const;

export async function GET() {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const wilayah = filterWilayah(admin);
  const pengajuan = await prisma.pengajuanPerubahanData.findMany({
    where: Object.keys(wilayah).length ? { penduduk: wilayah } : {},
    include: { penduduk: { select: { nik: true, namaLengkap: true, dusun: true, rw: true, rt: true } } },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
  });
  return NextResponse.json({ pengajuan });
}

export async function POST(req: Request) {
  const sesi = await ambilSesi();
  if (!sesi) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const nik = sesi.tipe === "warga" ? sesi.nik : String(b.nik ?? "");
  const perubahan: Record<string, string> = {};
  for (const f of FIELD_OK) if (b.perubahan?.[f]) perubahan[f] = String(b.perubahan[f]);
  if (!/^\d{16}$/.test(nik) || !Object.keys(perubahan).length || !b.alasan) {
    return NextResponse.json({ error: "NIK, minimal satu field perubahan, dan alasan wajib diisi." }, { status: 400 });
  }
  if (sesi.tipe === "admin") {
    const penduduk = await prisma.penduduk.findUnique({ where: { nik } });
    if (!penduduk) return NextResponse.json({ error: "NIK tidak ada di data penduduk." }, { status: 400 });
    if (!dalamWilayah(sesi, penduduk)) return NextResponse.json({ error: "Penduduk di luar wilayah akses Anda." }, { status: 403 });
  }
  const pengajuan = await prisma.pengajuanPerubahanData.create({
    data: { nik, dataPerubahanJson: perubahan, alasan: String(b.alasan), diajukanOleh: sesi.nama },
  });
  return NextResponse.json({ ok: true, pengajuan });
}

export async function PATCH(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const { id, status } = await req.json().catch(() => ({}));
  if (!["DISETUJUI", "DITOLAK"].includes(String(status))) return NextResponse.json({ error: "Status tidak valid." }, { status: 400 });
  const pengajuan = await prisma.pengajuanPerubahanData.findUnique({ where: { id: Number(id) }, include: { penduduk: true } });
  if (!pengajuan || pengajuan.status !== "PENDING") return NextResponse.json({ error: "Pengajuan tidak ditemukan / sudah diproses." }, { status: 404 });
  if (!dalamWilayah(admin, pengajuan.penduduk)) return NextResponse.json({ error: "Di luar wilayah akses Anda." }, { status: 403 });

  if (status === "DISETUJUI") {
    const data = (pengajuan.dataPerubahanJson ?? {}) as Record<string, string>;
    const update: Record<string, string> = {};
    for (const f of FIELD_OK) if (data[f]) update[f] = data[f];
    await prisma.penduduk.update({ where: { nik: pengajuan.nik }, data: update });
  }
  const updated = await prisma.pengajuanPerubahanData.update({ where: { id: pengajuan.id }, data: { status } });
  await catatLog(admin.nama, `Pengajuan perubahan -> ${status}`, "pengajuan", pengajuan.nik, admin.userId);
  return NextResponse.json({ ok: true, pengajuan: updated });
}
