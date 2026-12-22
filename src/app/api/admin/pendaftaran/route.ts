import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { filterWilayah, dalamWilayah, catatLog } from "@/lib/rbac";

// v10: antrean acc/tolak pendaftaran akun warga.
// Semua perangkat melihat pendaftar wilayahnya (RT/RW read-only supaya tahu
// siapa yang daftar di wilayahnya); keputusan Terima/Tolak oleh
// SUPER_ADMIN/KADES/KADUS dalam wilayah aksesnya. Tolak wajib alasan.
const BOLEH_MEMUTUSKAN = ["SUPER_ADMIN", "KADES", "KADUS"];

export async function GET(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "MENUNGGU";
  const wilayah = filterWilayah(admin);
  const daftar = await prisma.akunWarga.findMany({
    where: {
      ...(status === "SEMUA" ? {} : { status: status as never }),
      ...(Object.keys(wilayah).length ? { penduduk: wilayah } : {}),
    },
    include: {
      penduduk: {
        select: { namaLengkap: true, dusun: true, rw: true, rt: true, alamatLengkap: true, statusPenduduk: true, tanggalLahir: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  const menunggu = await prisma.akunWarga.count({
    where: { status: "MENUNGGU", ...(Object.keys(wilayah).length ? { penduduk: wilayah } : {}) },
  });
  return NextResponse.json({
    daftar: daftar.map(({ passwordHash, ...sisa }) => sisa),
    menunggu,
    role: admin.role,
    bolehMemutuskan: BOLEH_MEMUTUSKAN.includes(admin.role),
  });
}

export async function PATCH(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!BOLEH_MEMUTUSKAN.includes(admin.role))
    return NextResponse.json(
      { error: "RT/RW hanya melihat pendaftar wilayahnya. Keputusan acc/tolak oleh Kadus/admin desa." },
      { status: 403 },
    );
  const b = await req.json().catch(() => ({}));
  const aksi = String(b.aksi ?? "");
  if (!["TERIMA", "TOLAK"].includes(aksi))
    return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  const alasan = String(b.alasan ?? "").trim().slice(0, 1000);
  if (aksi === "TOLAK" && alasan.length < 3)
    return NextResponse.json({ error: "Menolak pendaftaran wajib pakai alasan yang jelas untuk warga." }, { status: 400 });

  const akun = await prisma.akunWarga.findUnique({
    where: { id: Number(b.id) },
    include: { penduduk: true },
  });
  if (!akun) return NextResponse.json({ error: "Pendaftar tidak ditemukan." }, { status: 404 });
  if (!dalamWilayah(admin, akun.penduduk))
    return NextResponse.json({ error: "Pendaftar di luar wilayah akses Anda." }, { status: 403 });
  if (akun.status !== "MENUNGGU")
    return NextResponse.json({ error: `Pendaftaran ini sudah diputuskan (${akun.status}).` }, { status: 409 });
  if (aksi === "TERIMA" && akun.penduduk.statusPenduduk !== "AKTIF")
    return NextResponse.json(
      { error: `Penduduk tercatat ${akun.penduduk.statusPenduduk}, akun tidak bisa diaktifkan. Tolak dengan alasan atau perbaiki data penduduk dulu.` },
      { status: 409 },
    );

  const updated = await prisma.akunWarga.update({
    where: { id: akun.id },
    data: {
      status: aksi === "TERIMA" ? "AKTIF" : "DITOLAK",
      catatanAdmin: aksi === "TOLAK" ? alasan : null,
      diputuskanOleh: `${admin.nama} (${admin.role})`,
      diputuskanPada: new Date(),
    },
    include: { penduduk: { select: { namaLengkap: true, dusun: true, rw: true, rt: true } } },
  });
  await catatLog(
    admin.nama,
    aksi === "TERIMA" ? "Acc pendaftaran warga" : "Tolak pendaftaran warga",
    "pendaftaran",
    `${akun.penduduk.namaLengkap} (${akun.penduduk.dusun} RT ${akun.penduduk.rt}/RW ${akun.penduduk.rw})${alasan ? `: ${alasan}` : ""}`,
    admin.userId,
  );
  const { passwordHash, ...tampil } = updated;
  return NextResponse.json({ ok: true, akun: tampil });
}
