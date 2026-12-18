// Parser CSV kecil untuk import penduduk (Tahap 2).
// Mendukung pemisah koma atau titik-koma (Excel Indonesia sering memakai ";"),
// field berpetik dua, dan petik ganda "" di dalam field.

export const KOLOM_PENDUDUK = [
  "nik", "no_kk", "nama_lengkap", "tempat_lahir", "tanggal_lahir",
  "jenis_kelamin", "agama", "pendidikan", "pekerjaan", "status_perkawinan",
  "hubungan_keluarga", "nama_ayah", "nama_ibu", "dusun", "rw", "rt",
  "alamat_lengkap",
] as const;

export const TEMPLATE_CSV_PENDUDUK =
  KOLOM_PENDUDUK.join(",") + "\n" +
  '3200000000000099,3200000000000199,Contoh Warga,Kasomalang,1990-01-15,Laki-laki,Islam,SMA,Petani,Kawin,Kepala Keluarga,Nama Ayah,Nama Ibu,Dusun 1,001,001,"Jl. Contoh No. 99, Dusun 1"\n';

export function parseCsv(teks: string): string[][] {
  const bersih = teks.replace(/^\uFEFF/, "");
  const barisPertama = bersih.split(/\r?\n/, 1)[0] ?? "";
  const pemisah = barisPertama.split(";").length > barisPertama.split(",").length ? ";" : ",";
  const hasil: string[][] = [];
  let baris: string[] = [];
  let field = "";
  let dalamPetik = false;
  for (let i = 0; i < bersih.length; i++) {
    const c = bersih[i];
    if (dalamPetik) {
      if (c === '"') {
        if (bersih[i + 1] === '"') { field += '"'; i++; }
        else dalamPetik = false;
      } else field += c;
    } else if (c === '"') {
      dalamPetik = true;
    } else if (c === pemisah) {
      baris.push(field); field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && bersih[i + 1] === "\n") i++;
      baris.push(field); field = "";
      if (baris.some((f) => f.trim() !== "")) hasil.push(baris);
      baris = [];
    } else field += c;
  }
  baris.push(field);
  if (baris.some((f) => f.trim() !== "")) hasil.push(baris);
  return hasil;
}

/** Escape satu nilai untuk CSV; awalan = + - @ dinetralkan agar Excel tidak menjalankannya sebagai formula. */
export function escapeCsv(nilai: unknown): string {
  let s = nilai === null || nilai === undefined ? "" : String(nilai);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buatCsv(header: readonly string[], baris: unknown[][]): string {
  return [header.join(","), ...baris.map((b) => b.map(escapeCsv).join(","))].join("\n") + "\n";
}
