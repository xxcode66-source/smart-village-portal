import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { dalamWilayah, catatLog } from "@/lib/rbac";

// Citizen 360°: biodata + KK + surat + PBB multi-NOP + bansos + log perubahan
// + histori pindah/meninggal (v3).
export async function GET(_req: Request, { params }: { params: Promise<{ nik: string }> }) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const { nik } = await params;
  const penduduk = await prisma.penduduk.findUnique({ where: { nik } });
  if (!penduduk) return NextResponse.json({ error: "Penduduk tidak ditemukan." }, { status: 404 });
  if (!dalamWilayah(admin, penduduk)) return NextResponse.json({ error: "Di luar wilayah akses Anda." }, { status: 403 });

  const [anggotaKk, bansos, kepemilikan, surat, pengajuan, riwayat] = await Promise.all([
    prisma.penduduk.findMany({ where: { noKk: penduduk.noKk }, orderBy: { tanggalLahir: "asc" } }),
    prisma.bansosWarga.findMany({ where: { nik }, orderBy: { tahunMulai: "desc" } }),
    prisma.pbbKepemilikan.findMany({ where: { nikPemilik: nik }, include: { sppt: { include: { tagihan: { orderBy: { tahun: "asc" } } } } } }),
    prisma.suratKeluar.findMany({ where: { nikPemohon: nik }, orderBy: { createdAt: "desc" } }),
    prisma.pengajuanPerubahanData.findMany({ where: { nik }, orderBy: { createdAt: "desc" } }),
    prisma.riwayatPenduduk.findMany({ where: { nik }, orderBy: { createdAt: "desc" } }),
  ]);
  const suratTampil = surat.map(({ fotoKtp, fotoKk, ...sisa }) => ({ ...sisa, adaFotoKtp: Boolean(fotoKtp), adaFotoKk: Boolean(fotoKk) }));
  return NextResponse.json({ penduduk, anggotaKk, bansos, kepemilikan, surat: suratTampil, pengajuan, riwayat });
}

// v3 — Tandai penduduk PINDAH / MENINGGAL / AKTIF_KEMBALI.
// Data tidak pernah dihapus: status berubah + satu baris histori permanen
// (tanggal, tujuan pindah opsional, keterangan, siapa yang mencatat), jadi
// warga yang sudah pindah/meninggal tetap terlihat pernah terdaftar di
// Desa Kasomalang Kulon. Hanya perangkat wilayahnya (Kades monitoring).
export async function PATCH(req: Request, { params }: { params: Promise<{ nik: string }> }) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!["SUPER_ADMIN", "KADUS", "RW", "RT"].includes(admin.role)) {
    return NextResponse.json({ error: "Tandai pindah/meninggal oleh Super Admin/Kadus/RW/RT wilayahnya. Kades akses monitoring." }, { status: 403 });
  }
  const { nik } = await params;
  const penduduk = await prisma.penduduk.findUnique({ where: { nik } });
  if (!penduduk) return NextResponse.json({ error: "Penduduk tidak ditemukan." }, { status: 404 });
  if (!dalamWilayah(admin, penduduk)) return NextResponse.json({ error: "Di luar wilayah akses Anda." }, { status: 403 });

  const b = await req.json().catch(() => ({}));
  const aksi = String(b.aksi ?? "");
  if (!["PINDAH", "MENINGGAL", "AKTIF_KEMBALI"].includes(aksi)) {
    return NextResponse.json({ error: "Aksi harus PINDAH, MENINGGAL, atau AKTIF_KEMBALI." }, { status: 400 });
  }
  const tanggal = b.tanggal ? new Date(String(b.tanggal)) : new Date();
  if (Number.isNaN(tanggal.getTime())) return NextResponse.json({ error: "Tanggal tidak valid." }, { status: 400 });
  if (tanggal.getTime() > Date.now() + 864e5) return NextResponse.json({ error: "Tanggal kejadian tidak boleh di masa depan." }, { status: 400 });
  const tujuan = aksi === "PINDAH" ? (String(b.tujuan ?? "").trim() || null) : null;
  const keterangan = String(b.keterangan ?? "").trim() || null;
  const statusBaru = aksi === "AKTIF_KEMBALI" ? "AKTIF" : aksi;

  const [terupdate, riwayat] = await prisma.$transaction([
    prisma.penduduk.update({
      where: { nik },
      data: {
        statusPenduduk: statusBaru as "AKTIF" | "PINDAH" | "MENINGGAL",
        tanggalStatus: aksi === "AKTIF_KEMBALI" ? null : tanggal,
        tujuanPindah: tujuan,
        keteranganStatus: keterangan,
      },
    }),
    prisma.riwayatPenduduk.create({
      data: { nik, jenis: aksi, tanggal, tujuan, keterangan, dicatatOleh: admin.nama },
    }),
  ]);
  await catatLog(
    admin.nama,
    aksi === "PINDAH" ? "Tandai penduduk pindah" : aksi === "MENINGGAL" ? "Tandai penduduk meninggal" : "Aktifkan kembali penduduk",
    "penduduk",
    `${penduduk.namaLengkap} (${nik})${tujuan ? ` → ${tujuan}` : ""}`,
    admin.userId,
  );
  return NextResponse.json({ ok: true, penduduk: terupdate, riwayat });
}
