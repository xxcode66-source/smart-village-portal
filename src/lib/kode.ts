import { randomBytes } from "node:crypto";
import { prisma } from "./prisma";

// v10: kode tiket (cek status tanpa login) & kode verifikasi QR surat.
// Alfabet tanpa huruf ambigu (0/O, 1/I/L) supaya gampang dibacakan warga.
const ALFABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function acak(panjang: number) {
  const bytes = randomBytes(panjang);
  return [...bytes].map((b) => ALFABET[b % ALFABET.length]).join("");
}

/** Kode tiket terbaca manusia, mis. SRT-7K4M9Q / LPR-... / OJK-... */
export function buatKodeTiket(prefix: "SRT" | "LPR" | "OJK") {
  return `${prefix}-${acak(6)}`;
}

/** Kode verifikasi QR: panjang & acak penuh, tidak mengandung data warga. */
export function buatKodeVerifikasi() {
  return acak(24);
}

/** Normalisasi nomor HP Indonesia untuk perbandingan: 08.. / 62.. / +62.. */
export function normalisasiHp(v: unknown): string {
  let d = String(v ?? "").replace(/\D/g, "");
  if (d.startsWith("62")) d = "0" + d.slice(2);
  return d;
}

export function hpValid(v: unknown): boolean {
  const d = normalisasiHp(v);
  return /^08\d{7,13}$/.test(d);
}

/**
 * Lengkapi kode tiket/verifikasi surat & laporan lama yang belum punya
 * (data sebelum v10), supaya QR dan cek status berlaku juga untuk riwayat
 * lama. Dipanggil malas (lazy) dari API yang menampilkannya.
 */
export async function lengkapiKodeSurat(ids?: number[]) {
  const kurang = await prisma.suratKeluar.findMany({
    where: {
      ...(ids?.length ? { id: { in: ids } } : {}),
      OR: [{ kodeTiket: null }, { statusPengajuan: "SELESAI", kodeVerifikasi: null }],
    },
    select: { id: true, kodeTiket: true, kodeVerifikasi: true, statusPengajuan: true },
    take: 200,
  });
  for (const s of kurang) {
    try {
      await prisma.suratKeluar.update({
        where: { id: s.id },
        data: {
          kodeTiket: s.kodeTiket ?? buatKodeTiket("SRT"),
          kodeVerifikasi:
            s.kodeVerifikasi ?? (s.statusPengajuan === "SELESAI" ? buatKodeVerifikasi() : null),
        },
      });
    } catch {
      // Bentrok kode acak sangat langka; percobaan berikutnya melengkapi.
    }
  }
}

export async function lengkapiKodeLaporan(ids?: number[]) {
  const kurang = await prisma.laporanWarga.findMany({
    where: { ...(ids?.length ? { id: { in: ids } } : {}), kodeTiket: null },
    select: { id: true },
    take: 200,
  });
  for (const l of kurang) {
    try {
      await prisma.laporanWarga.update({ where: { id: l.id }, data: { kodeTiket: buatKodeTiket("LPR") } });
    } catch {
      // abaikan bentrok langka
    }
  }
}

/** Tarif ojek default bila tabel masih kosong (admin bisa mengubah). */
export const TARIF_OJEK_DEFAULT = [
  { zona: "DALAM_DUSUN", label: "Dalam satu dusun", nominal: 5000, urutan: 1 },
  { zona: "ANTAR_DUSUN", label: "Antar dusun (dalam desa)", nominal: 10000, urutan: 2 },
  { zona: "KE_KECAMATAN", label: "Ke kecamatan / luar desa dekat", nominal: 20000, urutan: 3 },
];

export async function ambilTarifOjek() {
  const ada = await prisma.tarifOjek.findMany({ orderBy: { urutan: "asc" } });
  if (ada.length) return ada;
  for (const t of TARIF_OJEK_DEFAULT) {
    await prisma.tarifOjek.upsert({ where: { zona: t.zona }, update: {}, create: t });
  }
  return prisma.tarifOjek.findMany({ orderBy: { urutan: "asc" } });
}
