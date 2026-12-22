import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibWarga } from "@/lib/auth";
import { lengkapiKodeSurat, lengkapiKodeLaporan } from "@/lib/kode";

// Dashboard mandiri warga: HANYA data NIK-nya sendiri (dari sesi, bukan parameter).
export async function GET() {
  const warga = await wajibWarga();
  if (!warga) return NextResponse.json({ error: "Login warga dulu." }, { status: 401 });
  await Promise.all([lengkapiKodeSurat().catch(() => {}), lengkapiKodeLaporan().catch(() => {})]);
  const penduduk = await prisma.penduduk.findUnique({ where: { nik: warga.nik } });
  if (!penduduk) return NextResponse.json({ error: "Data penduduk tidak ditemukan." }, { status: 404 });
  const [anggotaKk, bansos, kepemilikan, surat, pengajuan, setoran, produkSaya, laporanSaya, berita, jadwal] = await Promise.all([
    // Anggota 1 KK lengkap dengan NIK tiap orang (istri/anak/lainnya) — hanya
    // keluarga sendiri dari sesi login, bukan data orang lain.
    prisma.penduduk.findMany({ where: { noKk: penduduk.noKk }, select: { nik: true, namaLengkap: true, hubunganKeluarga: true, tanggalLahir: true, jenisKelamin: true, statusPenduduk: true, tanggalStatus: true, tujuanPindah: true }, orderBy: { tanggalLahir: "asc" } }),
    prisma.bansosWarga.findMany({ where: { nik: warga.nik }, include: { penyaluran: { orderBy: { tanggal: "desc" }, take: 24 } }, orderBy: [{ statusAktif: "desc" }, { tahunMulai: "asc" }] }),
    prisma.pbbKepemilikan.findMany({ where: { nikPemilik: warga.nik, statusKepemilikan: "AKTIF" }, include: { sppt: { include: { tagihan: { orderBy: { tahun: "asc" } } } } } }),
    prisma.suratKeluar.findMany({ where: { nikPemohon: warga.nik }, orderBy: { createdAt: "desc" } }),
    prisma.pengajuanPerubahanData.findMany({ where: { nik: warga.nik }, orderBy: { createdAt: "desc" } }),
    prisma.pbbSetoran.findMany({ where: { nikPembayar: warga.nik }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.produkUmkm.findMany({ where: { nikPenjual: warga.nik }, orderBy: { createdAt: "desc" } }),
    prisma.laporanWarga.findMany({ where: { nikPelapor: warga.nik }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.beritaDesa.findMany({ where: { isPublik: true }, orderBy: { createdAt: "desc" }, take: 5, select: { id: true, judul: true, kategori: true, ringkasan: true, createdAt: true } }),
    prisma.jadwalDesa.findMany({ where: { isPublik: true, tanggalMulai: { gte: new Date(Date.now() - 864e5) } }, orderBy: { tanggalMulai: "asc" }, take: 5 }),
  ]);
  // Foto KTP/KK tidak dikirim balik ke HP warga (hemat data + privat);
  // cukup penanda lampirannya sudah diterima desa.
  const suratTampil = surat.map(({ fotoKtp, fotoKk, ...sisa }) => ({ ...sisa, adaFotoKtp: Boolean(fotoKtp), adaFotoKk: Boolean(fotoKk) }));
  return NextResponse.json({ penduduk, anggotaKk, bansos, kepemilikan, surat: suratTampil, pengajuan, setoran, produkSaya, laporanSaya, berita, jadwal });
}
