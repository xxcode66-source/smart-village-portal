// Rate limit sederhana in-memory (Tahap 2, catatan QA Dewi).
// Cocok untuk deployment 1 instance / lokal XAMPP seperti portal desa ini.
// Bila nanti jalan multi-instance, pindahkan hitungan ke Redis/database —
// batas per-IP saja tidak cukup karena penyerang bisa ganti-ganti identifier,
// jadi setiap scope dibatasi per-IP DAN per-IP+identifier.
import { NextResponse } from "next/server";

type Ember = { hitung: number; resetPada: number };
const ember = new Map<string, Ember>();
const MAKS_EMBER = 5000;

function ipDari(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip")?.trim() || "lokal";
}

function bersihkan(sekarang: number) {
  if (ember.size < MAKS_EMBER) return;
  for (const [k, v] of ember) if (v.resetPada <= sekarang) ember.delete(k);
  // Masih penuh (serangan flood): buang yang paling cepat reset.
  if (ember.size >= MAKS_EMBER) {
    const urut = [...ember.entries()].sort((a, b) => a[1].resetPada - b[1].resetPada);
    for (const [k] of urut.slice(0, 1000)) ember.delete(k);
  }
}

/** Catat 1 percobaan; kembalikan detik tunggu bila melebihi batas, 0 bila boleh. */
function catat(kunci: string, maks: number, jendelaMs: number, sekarang: number): number {
  const ada = ember.get(kunci);
  if (!ada || ada.resetPada <= sekarang) {
    ember.set(kunci, { hitung: 1, resetPada: sekarang + jendelaMs });
    return 0;
  }
  ada.hitung += 1;
  if (ada.hitung > maks) return Math.max(1, Math.ceil((ada.resetPada - sekarang) / 1000));
  return 0;
}

export type HasilBatas = { boleh: true } | { boleh: false; tungguDetik: number };

/**
 * Batasi satu scope (mis. "login-admin") per IP dan per IP+identifier.
 * Identifier = username/NIK yang sedang dicoba (boleh kosong).
 */
export function batasi(
  req: Request,
  scope: string,
  identifier: string,
  opsi: { maksPerIp: number; maksPerIdentifier: number; jendelaMenit: number },
): HasilBatas {
  const sekarang = Date.now();
  bersihkan(sekarang);
  const jendelaMs = opsi.jendelaMenit * 60_000;
  const ip = ipDari(req);
  const tungguIp = catat(`${scope}|ip|${ip}`, opsi.maksPerIp, jendelaMs, sekarang);
  const id = identifier.trim().toLowerCase();
  const tungguId = id ? catat(`${scope}|id|${ip}|${id}`, opsi.maksPerIdentifier, jendelaMs, sekarang) : 0;
  const tunggu = Math.max(tungguIp, tungguId);
  return tunggu > 0 ? { boleh: false, tungguDetik: tunggu } : { boleh: true };
}

/** Login berhasil: kosongkan hitungan identifier itu supaya user sah tidak terkunci. */
export function resetBatas(req: Request, scope: string, identifier: string) {
  ember.delete(`${scope}|id|${ipDari(req)}|${identifier.trim().toLowerCase()}`);
}

export function responsTerlaluBanyak(tungguDetik: number) {
  const menit = Math.ceil(tungguDetik / 60);
  return NextResponse.json(
    { error: `Terlalu banyak percobaan. Coba lagi dalam ±${menit} menit.` },
    { status: 429, headers: { "Retry-After": String(tungguDetik) } },
  );
}
