// Parser format monografi penduduk (contoh: MONOGRAFI_DESA.xlsx dari desa).
//
// Format contoh: baris judul di atas ("DATA PENDUDUK 2022" / nama desa),
// lalu header dua tingkat:
//   NO | NIK | KK | NAMA LENGKAP | TEMPAT TGL LAHIR (tempat | tanggal) |
//   JK | ALAMAT (KAMPUNG | RT | RW) | UMUR | SHDK | AGAMA | PENDIDIKAN |
//   PEKERJAAN | AYAH | IBU
//
// Parser ini menerima baris sel mentah (string | number | Date | null) dari
// .xlsx (exceljs) atau .csv, mendeteksi baris header dari kata NIK + NAMA,
// dan memetakan kolom berdasarkan nama header. UMUR diabaikan (dihitung dari
// tanggal lahir). Status perkawinan tidak ada di format monografi, jadi
// diisi "-" — keterbatasan format, bisa dilengkapi manual per penduduk.
import { WILAYAH, wilayahValid } from "./wilayah";

export type SelMentah = string | number | Date | null | undefined;

export interface PendudukImpor {
  nik: string;
  noKk: string;
  namaLengkap: string;
  tempatLahir: string;
  tanggalLahir: Date;
  jenisKelamin: string;
  agama: string;
  pendidikan: string;
  pekerjaan: string;
  statusPerkawinan: string;
  hubunganKeluarga: string;
  namaAyah: string;
  namaIbu: string;
  dusun: string;
  rw: string;
  rt: string;
  alamatLengkap: string;
}

export interface BarisGagal {
  baris: number;
  nik: string;
  alasan: string;
}

export interface HasilParseMonografi {
  total: number;
  records: (PendudukImpor & { baris: number })[];
  gagal: BarisGagal[];
}

/** True bila baris-baris ini kelihatan seperti format monografi (ada header NIK + NAMA). */
export function terdeteksiMonografi(baris: SelMentah[][]): boolean {
  return cariBarisHeader(baris) !== -1;
}

function teksSel(v: SelMentah): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "number") {
    // NIK/KK 16 digit yang tersimpan sebagai angka di Excel: tulis utuh,
    // jangan sampai jadi notasi ilmiah (3.2E+15).
    return Number.isInteger(v) ? v.toFixed(0) : String(v);
  }
  return String(v).trim();
}

function normalHeader(v: SelMentah): string {
  return teksSel(v).toUpperCase().replace(/\s+/g, " ").trim();
}

function cariBarisHeader(baris: SelMentah[][]): number {
  const batas = Math.min(baris.length, 15);
  for (let i = 0; i < batas; i++) {
    const sel = baris[i].map(normalHeader);
    if (sel.includes("NIK") && sel.some((s) => s.includes("NAMA"))) return i;
  }
  return -1;
}

function judulKata(s: string): string {
  return s
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function padWilayah(v: string): string {
  const t = v.trim();
  return /^\d{1,3}$/.test(t) ? t.padStart(3, "0") : t;
}

/** Dusun diturunkan dari nomor RW mengikuti struktur wilayah desa. */
function dusunDariRw(rw: string): string | null {
  for (const [dusun, daftarRw] of Object.entries(WILAYAH)) {
    if (rw in daftarRw) return dusun;
  }
  return null;
}

function parseTanggal(v: SelMentah): Date | null {
  if (v instanceof Date) {
    if (Number.isNaN(v.getTime())) return null;
    return new Date(Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate()));
  }
  if (typeof v === "number" && v > 20000 && v < 80000) {
    // Nomor seri tanggal Excel (epoch 1899-12-30).
    const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 86_400_000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const s = teksSel(v);
  let y = 0, m = 0, d = 0;
  let cocok = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (cocok) { y = +cocok[1]; m = +cocok[2]; d = +cocok[3]; }
  else {
    cocok = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
    if (!cocok) return null;
    d = +cocok[1]; m = +cocok[2]; y = +cocok[3];
  }
  const tanggal = new Date(Date.UTC(y, m - 1, d));
  if (
    tanggal.getUTCFullYear() !== y || tanggal.getUTCMonth() !== m - 1 || tanggal.getUTCDate() !== d ||
    y < 1900 || tanggal.getTime() > Date.now()
  ) return null;
  return tanggal;
}

function normalJenisKelamin(s: string): string | null {
  const t = s.trim().toUpperCase();
  if (["LAKI-LAKI", "LAKI LAKI", "L", "PRIA"].includes(t)) return "Laki-laki";
  if (["PEREMPUAN", "P", "WANITA"].includes(t)) return "Perempuan";
  return null;
}

/**
 * Parse baris mentah format monografi jadi record penduduk siap simpan.
 * Baris invalid/duplikat di dalam file masuk daftar gagal, bukan menggagalkan
 * seluruh impor. Melempar Error bila header monografi tidak ditemukan.
 */
export function parseMonografi(barisMentah: SelMentah[][]): HasilParseMonografi {
  const idxHeader = cariBarisHeader(barisMentah);
  if (idxHeader === -1) {
    throw new Error(
      "Header format monografi tidak ditemukan (harus ada kolom NIK dan NAMA LENGKAP). " +
      "Unduh Template Monografi lalu isi sesuai kolomnya.",
    );
  }
  const header = barisMentah[idxHeader].map(normalHeader);
  // Baris di bawah header bisa jadi sub-header (KAMPUNG | RT | RW).
  const sub = (barisMentah[idxHeader + 1] ?? []).map(normalHeader);
  const adaSubHeader = sub.some((s) => ["KAMPUNG", "RT", "RW", "DUSUN"].includes(s));
  const idxDataMulai = idxHeader + (adaSubHeader ? 2 : 1);

  const cari = (...nama: string[]) => header.findIndex((h) => nama.includes(h));
  const cariSub = (...nama: string[]) => (adaSubHeader ? sub.findIndex((h) => nama.includes(h)) : -1);
  const cariMengandung = (kata: string) => header.findIndex((h) => h.includes(kata));

  const kol = {
    nik: cari("NIK"),
    kk: cari("KK", "NO KK", "NO. KK", "NOMOR KK"),
    nama: cariMengandung("NAMA"),
    // "TEMPAT TGL LAHIR" membentang 2 kolom: tempat lalu tanggal.
    tempatLahir: cariMengandung("TEMPAT"),
    tanggalLahir: -1,
    jk: cari("JK", "JENIS KELAMIN"),
    kampung: cariSub("KAMPUNG", "DUSUN"),
    rt: cariSub("RT"),
    rw: cariSub("RW"),
    shdk: cari("SHDK", "HUBUNGAN KELUARGA", "STATUS HUBUNGAN DALAM KELUARGA"),
    agama: cari("AGAMA"),
    pendidikan: cari("PENDIDIKAN"),
    pekerjaan: cari("PEKERJAAN"),
    ayah: cari("AYAH", "NAMA AYAH"),
    ibu: cari("IBU", "NAMA IBU"),
  };
  if (kol.tempatLahir !== -1) kol.tanggalLahir = kol.tempatLahir + 1;
  if (kol.kampung === -1) {
    // Tanpa sub-header: ALAMAT membentang KAMPUNG | RT | RW.
    const alamat = cari("ALAMAT");
    if (alamat !== -1) { kol.kampung = alamat; kol.rt = alamat + 1; kol.rw = alamat + 2; }
  }
  const wajib: [string, number][] = [
    ["NIK", kol.nik], ["KK", kol.kk], ["NAMA LENGKAP", kol.nama],
    ["TEMPAT TGL LAHIR", kol.tempatLahir], ["JK", kol.jk],
    ["ALAMAT (KAMPUNG/RT/RW)", kol.kampung],
  ];
  const hilang = wajib.filter(([, i]) => i === -1).map(([n]) => n);
  if (hilang.length > 0) {
    throw new Error(`Kolom monografi tidak ditemukan: ${hilang.join(", ")}. Unduh Template Monografi lalu isi sesuai kolomnya.`);
  }

  const ambil = (r: SelMentah[], i: number) => (i === -1 ? "" : teksSel(r[i]));
  const records: HasilParseMonografi["records"] = [];
  const gagal: BarisGagal[] = [];
  const nikDiFile = new Set<string>();
  let total = 0;

  for (let n = idxDataMulai; n < barisMentah.length; n++) {
    const r = barisMentah[n];
    if (!r.some((c) => teksSel(c) !== "")) continue;
    total += 1;
    const nomorBaris = n + 1;
    const nik = ambil(r, kol.nik).replace(/\s/g, "");
    const tolak = (alasan: string) => gagal.push({ baris: nomorBaris, nik: nik || "-", alasan });

    const noKk = ambil(r, kol.kk).replace(/\s/g, "");
    const namaLengkap = ambil(r, kol.nama);
    const tempatLahir = ambil(r, kol.tempatLahir);
    const tanggalLahir = parseTanggal(r[kol.tanggalLahir]);
    const jenisKelamin = normalJenisKelamin(ambil(r, kol.jk));
    const kampung = ambil(r, kol.kampung).replace(/\s+/g, " ");
    const rt = padWilayah(ambil(r, kol.rt));
    const rw = padWilayah(ambil(r, kol.rw));
    const dusun = dusunDariRw(rw);

    if (!/^\d{16}$/.test(nik)) { tolak("NIK harus 16 digit angka (cek Excel tidak mengubahnya jadi notasi ilmiah)."); continue; }
    if (!/^\d{16}$/.test(noKk)) { tolak("No. KK harus 16 digit angka."); continue; }
    if (!namaLengkap) { tolak("Nama lengkap wajib diisi."); continue; }
    if (!tempatLahir) { tolak("Tempat lahir wajib diisi."); continue; }
    if (!tanggalLahir) { tolak("Tanggal lahir tidak valid (format DD-MM-YYYY, contoh 15-01-1990)."); continue; }
    if (!jenisKelamin) { tolak('JK harus "LAKI-LAKI" atau "PEREMPUAN".'); continue; }
    if (!dusun || !wilayahValid(dusun, rw, rt)) {
      tolak(`RT ${rt || "-"} / RW ${rw || "-"} tidak ada di struktur Desa Kasomalang Kulon (7 RW, 29 RT).`);
      continue;
    }
    if (nikDiFile.has(nik)) { tolak("NIK duplikat di dalam file ini."); continue; }
    nikDiFile.add(nik);

    const alamatKampung = kampung ? judulKata(kampung.replace(/^KAMP\.?\s+/i, "Kampung ")) : dusun;
    records.push({
      baris: nomorBaris,
      nik,
      noKk,
      namaLengkap: judulKata(namaLengkap),
      tempatLahir: judulKata(tempatLahir),
      tanggalLahir,
      jenisKelamin,
      agama: judulKata(ambil(r, kol.agama)) || "-",
      pendidikan: ambil(r, kol.pendidikan) || "-",
      pekerjaan: judulKata(ambil(r, kol.pekerjaan)) || "-",
      // Format monografi tidak punya status perkawinan.
      statusPerkawinan: "-",
      hubunganKeluarga: judulKata(ambil(r, kol.shdk)) || "-",
      namaAyah: judulKata(ambil(r, kol.ayah)) || "-",
      namaIbu: judulKata(ambil(r, kol.ibu)) || "-",
      dusun,
      rw,
      rt,
      alamatLengkap: `${alamatKampung} RT ${rt}/RW ${rw}, Desa Kasomalang Kulon`,
    });
  }

  return { total, records, gagal };
}
