import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { filterWilayah } from "@/lib/rbac";

/**
 * Ringkasan dashboard perangkat desa — SEMUA angka terfilter wilayah akses
 * akun (RT hanya melihat RT-nya). Modul yang bukan urusan RT
 * (konten/marketplace/galeri/jadwal) tidak dikirim untuk role RT.
 */
export async function GET() {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const wilayah = filterWilayah(admin);
  const terbatas = Object.keys(wilayah).length > 0;
  const rt = admin.role === "RT";
  const tahunIni = new Date().getFullYear();
  const awalBulan = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

  // NIK penduduk wilayah ini — untuk memfilter tabel tanpa relasi wilayah
  // (laporan warga, setoran PBB) supaya RT tidak melihat wilayah lain.
  const nikWilayah = terbatas
    ? (await prisma.penduduk.findMany({ where: wilayah, select: { nik: true } })).map((p) => p.nik)
    : null;
  const filterNik = (field: string) => (nikWilayah ? { [field]: { in: nikWilayah } } : {});

  const [
    pendudukAktif, suratMenunggu, pengajuanMenunggu, tagihan, log,
    setoranMenunggu, produkPending, laporanBaru, beritaTotal, produkTotal,
    jadwalTerdekat, bansosAktif, suratTotal, suratBulanIni, suratTerbaru,
    pengajuanTerbaru, laporanTerbaru, spptTotal, spptBelumTertaut,
    pendaftaranMenunggu, resetMenunggu, driverMenunggu, orderOjekBerjalan,
  ] = await Promise.all([
    prisma.penduduk.findMany({
      where: { ...wilayah, statusPenduduk: "AKTIF" },
      select: {
        noKk: true, jenisKelamin: true, tanggalLahir: true, pekerjaan: true,
        pendidikan: true, dusun: true, rw: true, rt: true,
      },
    }),
    prisma.suratKeluar.count({ where: { statusPengajuan: { in: ["DIAJUKAN_WARGA", "DIPROSES"] }, ...(terbatas ? { pemohon: wilayah } : {}) } }),
    prisma.pengajuanPerubahanData.count({ where: { status: "PENDING", ...(terbatas ? { penduduk: wilayah } : {}) } }),
    prisma.pbbTagihan.findMany({ where: { sppt: wilayah }, select: { tahun: true, nominalPajak: true, statusBayar: true } }),
    admin.role === "SUPER_ADMIN" ? prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }) : Promise.resolve([]),
    prisma.pbbSetoran.count({ where: { status: { in: ["MENUNGGU_RT", "MENUNGGU_DESA"] }, ...filterNik("nikPembayar") } }),
    rt ? Promise.resolve(0) : prisma.produkUmkm.count({ where: { status: "PENDING" } }),
    prisma.laporanWarga.count({ where: { status: "BARU", ...filterNik("nikPelapor") } }),
    rt ? Promise.resolve(0) : prisma.beritaDesa.count({ where: { isPublik: true } }),
    rt ? Promise.resolve(0) : prisma.produkUmkm.count({ where: { status: "DISETUJUI" } }),
    rt ? Promise.resolve([]) : prisma.jadwalDesa.findMany({ where: { tanggalMulai: { gte: new Date(Date.now() - 864e5) } }, orderBy: { tanggalMulai: "asc" }, take: 4 }),
    prisma.bansosWarga.count({ where: { statusAktif: true, ...(terbatas ? { penduduk: wilayah } : {}) } }),
    prisma.suratKeluar.count({ where: terbatas ? { pemohon: wilayah } : {} }),
    prisma.suratKeluar.count({ where: { createdAt: { gte: awalBulan }, ...(terbatas ? { pemohon: wilayah } : {}) } }),
    prisma.suratKeluar.findMany({
      where: terbatas ? { pemohon: wilayah } : {},
      select: {
        id: true, jenisSurat: true, perihal: true, statusPengajuan: true, createdAt: true,
        pemohon: { select: { namaLengkap: true, dusun: true, rw: true, rt: true } },
      },
      orderBy: { createdAt: "desc" }, take: 5,
    }),
    prisma.pengajuanPerubahanData.findMany({
      where: terbatas ? { penduduk: wilayah } : {},
      select: {
        id: true, alasan: true, status: true, createdAt: true,
        penduduk: { select: { namaLengkap: true, dusun: true, rw: true, rt: true } },
      },
      orderBy: { createdAt: "desc" }, take: 5,
    }),
    prisma.laporanWarga.findMany({
      where: filterNik("nikPelapor"),
      select: { id: true, judul: true, kategori: true, namaPelapor: true, status: true, createdAt: true },
      orderBy: { createdAt: "desc" }, take: 5,
    }),
    prisma.pbbSppt.count({ where: wilayah }),
    prisma.pbbSppt.count({ where: { ...wilayah, kepemilikan: { none: { statusKepemilikan: "AKTIF" } } } }),
    // v10 antrean baru, terfilter wilayah yang sama.
    prisma.akunWarga.count({ where: { status: "MENUNGGU", ...(terbatas ? { penduduk: wilayah } : {}) } }),
    ["SUPER_ADMIN", "KADES"].includes(admin.role)
      ? prisma.permintaanResetPassword.count({ where: { status: "MENUNGGU" } })
      : Promise.resolve(0),
    rt ? Promise.resolve(0) : prisma.driverOjek.count({ where: { status: "MENUNGGU" } }),
    rt ? Promise.resolve(0) : prisma.orderOjek.count({ where: { status: { in: ["MENCARI_DRIVER", "DIAMBIL", "DIANTAR"] } } }),
  ]);

  // --- Demografi dari penduduk aktif wilayah ini ---
  const totalPenduduk = pendudukAktif.length;
  const totalKk = new Set(pendudukAktif.map((p) => p.noKk)).size;
  const laki = pendudukAktif.filter((p) => /laki/i.test(p.jenisKelamin)).length;
  const perempuan = totalPenduduk - laki;
  const sekarang = Date.now();
  const kelompokUmur = [
    ["0–5 th", 0, 5], ["6–12 th", 6, 12], ["13–17 th", 13, 17], ["18–25 th", 18, 25],
    ["26–45 th", 26, 45], ["46–60 th", 46, 60], ["60+ th", 61, 200],
  ].map(([label, min, maks]) => ({
    label: label as string,
    jumlah: pendudukAktif.filter((p) => {
      const umur = Math.floor((sekarang - new Date(p.tanggalLahir).getTime()) / (365.25 * 864e5));
      return umur >= (min as number) && umur <= (maks as number);
    }).length,
  }));
  const hitungTop = (ambil: (p: (typeof pendudukAktif)[number]) => string, n = 6) => {
    const m = new Map<string, number>();
    for (const p of pendudukAktif) {
      const k = (ambil(p) || "-").trim() || "-";
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return [...m.entries()].map(([label, jumlah]) => ({ label, jumlah }))
      .sort((a, b) => b.jumlah - a.jumlah).slice(0, n);
  };
  const perDusunMap = new Map<string, number>();
  const perRtMap = new Map<string, number>();
  for (const p of pendudukAktif) {
    perDusunMap.set(p.dusun, (perDusunMap.get(p.dusun) ?? 0) + 1);
    const k = `${p.dusun} · RT ${p.rt}/RW ${p.rw}`;
    perRtMap.set(k, (perRtMap.get(k) ?? 0) + 1);
  }

  // --- PBB ---
  const perTahun = Array.from({ length: tahunIni - 2019 + 1 }, (_, i) => 2019 + i).map((tahun) => {
    const rows = tagihan.filter((t) => t.tahun === tahun);
    return { tahun, target: rows.reduce((a, t) => a + t.nominalPajak, 0), realisasi: rows.filter((t) => t.statusBayar === "LUNAS").reduce((a, t) => a + t.nominalPajak, 0) };
  });
  const tunggakan = tagihan.filter((t) => t.statusBayar === "BELUM_BAYAR").reduce((a, t) => a + t.nominalPajak, 0);
  const tahunRows = tagihan.filter((t) => t.tahun === tahunIni);
  const targetTahunIni = tahunRows.reduce((a, t) => a + t.nominalPajak, 0);
  const realisasiTahunIni = tahunRows.filter((t) => t.statusBayar === "LUNAS").reduce((a, t) => a + t.nominalPajak, 0);
  const persenPbbTahunIni = targetTahunIni ? Math.round((realisasiTahunIni / targetTahunIni) * 100) : 0;

  return NextResponse.json({
    nama: admin.nama, role: admin.role, wilayah, totalPenduduk, totalKk,
    laki, perempuan, kelompokUmur,
    pekerjaanTop: hitungTop((p) => p.pekerjaan),
    pendidikanTop: hitungTop((p) => p.pendidikan),
    perDusun: [...perDusunMap.entries()].map(([dusun, jumlah]) => ({ dusun, jumlah })).sort((a, b) => a.dusun.localeCompare(b.dusun)),
    perRt: [...perRtMap.entries()].map(([label, jumlah]) => ({ label, jumlah })).sort((a, b) => a.label.localeCompare(b.label)),
    suratMenunggu, pengajuanMenunggu, perTahun, tunggakan, log,
    setoranMenunggu, produkPending, laporanBaru, beritaTotal, produkTotal,
    jadwalTerdekat, bansosAktif, suratTotal, suratBulanIni, suratTerbaru,
    pengajuanTerbaru, laporanTerbaru,
    spptTotal, spptBelumTertaut, spptTertaut: spptTotal - spptBelumTertaut,
    targetTahunIni, realisasiTahunIni, persenPbbTahunIni, tahunIni,
    pendaftaranMenunggu, resetMenunggu, driverMenunggu, orderOjekBerjalan,
  });
}
