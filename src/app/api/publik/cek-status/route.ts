import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { batasi, responsTerlaluBanyak } from "@/lib/rate-limit";

// v10: cek status pengajuan tanpa login — kode tiket + NIK.
// Hanya timeline/status; tidak menampilkan isi surat/laporan/order,
// foto, atau data orang lain. Kode/NIK salah = pesan generik yang sama.
export async function POST(req: Request) {
  const { kode, nik } = await req.json().catch(() => ({}));
  const kodeBersih = String(kode ?? "").trim().toUpperCase();
  if (!/^[A-Z]{3}-[A-Z0-9]{6}$/.test(kodeBersih) || !/^\d{16}$/.test(String(nik ?? ""))) {
    return NextResponse.json(
      { error: "Isi kode tiket (mis. SRT-7K4M9Q) dan NIK 16 digit yang dipakai saat mengajukan." },
      { status: 400 },
    );
  }
  const batas = batasi(req, "cek-status", `${kodeBersih}|${nik}`, {
    maksPerIp: 30,
    maksPerIdentifier: 10,
    jendelaMenit: 10,
  });
  if (!batas.boleh) return responsTerlaluBanyak(batas.tungguDetik);

  const tidakKetemu = NextResponse.json(
    { ditemukan: false, pesan: "Kode tiket dan NIK tidak cocok dengan pengajuan mana pun. Periksa lagi kodenya, atau login ke Portal Warga untuk melihat riwayat Anda." },
    { status: 404 },
  );

  if (kodeBersih.startsWith("SRT-")) {
    const s = await prisma.suratKeluar.findUnique({ where: { kodeTiket: kodeBersih } });
    if (!s || s.nikPemohon !== String(nik)) return tidakKetemu;
    const isi = (s.isiSuratJson ?? {}) as { riwayatStatus?: { status: string; pada: string; catatan?: string }[] };
    return NextResponse.json({
      ditemukan: true,
      jenis: "Surat",
      judul: s.jenisSurat,
      kodeTiket: s.kodeTiket,
      status: s.statusPengajuan,
      nomorSurat: s.nomorSurat,
      catatanAdmin: ["PERLU_PERBAIKAN", "DITOLAK"].includes(s.statusPengajuan) ? s.catatanAdmin : null,
      diajukanPada: s.createdAt,
      diperbaruiPada: s.updatedAt,
      timeline: [
        { status: "DIAJUKAN_WARGA", pada: s.createdAt.toISOString() },
        ...(isi.riwayatStatus ?? []).map((r) => ({ status: r.status, pada: r.pada })),
      ],
    });
  }

  if (kodeBersih.startsWith("LPR-")) {
    const l = await prisma.laporanWarga.findUnique({ where: { kodeTiket: kodeBersih } });
    if (!l || l.nikPelapor !== String(nik)) return tidakKetemu;
    return NextResponse.json({
      ditemukan: true,
      jenis: "Laporan Warga",
      judul: l.judul,
      kodeTiket: l.kodeTiket,
      status: l.status,
      tanggapan: l.tanggapan,
      diajukanPada: l.createdAt,
      diperbaruiPada: l.updatedAt,
      timeline: [
        { status: "BARU", pada: l.createdAt.toISOString() },
        ...(l.status !== "BARU" ? [{ status: l.status, pada: l.updatedAt.toISOString() }] : []),
      ],
    });
  }

  if (kodeBersih.startsWith("OJK-")) {
    const o = await prisma.orderOjek.findUnique({
      where: { kodeTiket: kodeBersih },
      include: { driver: { select: { nama: true, motor: true, platNomor: true } } },
    });
    if (!o || o.nikPemesan !== String(nik)) return tidakKetemu;
    return NextResponse.json({
      ditemukan: true,
      jenis: "Ojek & Antar Desa",
      judul: o.jenis.replaceAll("_", " "),
      kodeTiket: o.kodeTiket,
      status: o.status,
      tarif: o.tarif,
      driver: o.driver,
      diajukanPada: o.createdAt,
      diperbaruiPada: o.updatedAt,
      timeline: [
        { status: o.sumber === "MARKETPLACE" ? "MENUNGGU_TOKO" : "MENCARI_DRIVER", pada: o.createdAt.toISOString() },
        ...(o.diambilPada ? [{ status: "DIAMBIL", pada: o.diambilPada.toISOString() }] : []),
        ...(o.selesaiPada ? [{ status: "SELESAI", pada: o.selesaiPada.toISOString() }] : []),
        ...(o.status === "BATAL" ? [{ status: "BATAL", pada: o.updatedAt.toISOString() }] : []),
      ],
    });
  }

  return tidakKetemu;
}
