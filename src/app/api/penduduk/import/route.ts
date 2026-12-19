import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { dalamWilayah, catatLog } from "@/lib/rbac";
import { wilayahValid } from "@/lib/wilayah";
import { KOLOM_PENDUDUK, TEMPLATE_CSV_PENDUDUK, parseCsv } from "@/lib/csv";
import { parseMonografi, terdeteksiMonografi, type SelMentah } from "@/lib/impor-monografi";

const MAKS_BARIS_CSV = 500;
const MAKS_BYTE_CSV = 1_000_000;
// Format monografi satu desa bisa ~9.000 baris, jadi batasnya lebih besar.
const MAKS_BARIS_MONOGRAFI = 10_000;
const MAKS_BYTE_FILE = 10_000_000;
const MAKS_GAGAL_DITAMPILKAN = 100;

// Unduh template. Default CSV internal; ?format=monografi untuk template
// Excel format monografi desa (header dua tingkat, contoh fiktif).
export async function GET(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (new URL(req.url).searchParams.get("format") === "monografi") {
    const buffer = await buatTemplateMonografi();
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="template-monografi-penduduk.xlsx"',
      },
    });
  }
  return new NextResponse(TEMPLATE_CSV_PENDUDUK, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="template-penduduk.csv"',
    },
  });
}

async function buatTemplateMonografi(): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("DATA PENDUDUK");
  ws.addRow(["DATA PENDUDUK"]);
  ws.addRow(["DESA KASOMALANG KULON"]);
  ws.addRow([]);
  ws.addRow([
    "NO", "NIK", "KK", "NAMA LENGKAP", "TEMPAT TGL LAHIR", "", "JK",
    "ALAMAT", "", "", "UMUR", "SHDK", "AGAMA", "PENDIDIKAN", "PEKERJAAN", "AYAH", "IBU",
  ]);
  ws.addRow(["", "", "", "", "", "", "", "KAMPUNG", "RT", "RW", "", "", "", "", "", "", ""]);
  // Contoh fiktif jelas — bukan data warga. NIK/KK ditulis sebagai teks.
  ws.addRow([
    1, "3200000000000099", "3200000000000199", "CONTOH WARGA FIKTIF", "SUBANG", "15-01-1990",
    "LAKI-LAKI", "KAMP. CONTOH", "001", "001", 35, "KEPALA KELUARGA", "ISLAM",
    "TAMAT SD/SEDERAJAT", "PETANI", "AYAH CONTOH", "IBU CONTOH",
  ]);
  ws.addRow([
    2, "3200000000000098", "3200000000000199", "ISTRI CONTOH FIKTIF", "SUBANG", "20-05-1993",
    "PEREMPUAN", "KAMP. CONTOH", "001", "001", 32, "ISTRI", "ISLAM",
    "SLTA/SEDERAJAT", "MENGURUS RUMAH TANGGA", "AYAH CONTOH", "IBU CONTOH",
  ]);
  const lebar = [5, 19, 19, 26, 15, 13, 12, 20, 6, 6, 7, 18, 11, 20, 24, 20, 20];
  lebar.forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  for (const baris of [4, 5]) {
    ws.getRow(baris).font = { bold: true };
    ws.getRow(baris).alignment = { horizontal: "center", vertical: "middle" };
  }
  ws.mergeCells("E4:F4");
  ws.mergeCells("H4:J4");
  for (let r = 6; r <= 7; r++) {
    ws.getCell(r, 2).numFmt = "@";
    ws.getCell(r, 3).numFmt = "@";
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}

function padWilayah(v: string): string {
  const t = v.trim();
  return /^\d{1,3}$/.test(t) ? t.padStart(3, "0") : t;
}

type Admin = NonNullable<Awaited<ReturnType<typeof wajibAdmin>>>;

// Import penduduk (Super Admin/Kadus). Dua format diterima:
// 1. Format monografi desa (.xlsx atau .csv) — header dua tingkat
//    NO|NIK|KK|NAMA LENGKAP|TEMPAT TGL LAHIR|JK|ALAMAT(KAMPUNG/RT/RW)|...
// 2. CSV internal (template lama) — JSON { csv } atau file .csv.
// Baris bermasalah/duplikat DILEWATI dan dilaporkan; data lama tidak ditimpa.
export async function POST(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!["SUPER_ADMIN", "KADUS"].includes(admin.role)) {
    return NextResponse.json({ error: "Import penduduk hanya Super Admin/Kadus." }, { status: 403 });
  }

  const tipeKonten = req.headers.get("content-type") ?? "";
  if (tipeKonten.includes("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File tidak ditemukan di upload." }, { status: 400 });
    }
    if (file.size > MAKS_BYTE_FILE) {
      return NextResponse.json({ error: "File terlalu besar (maks 10 MB)." }, { status: 413 });
    }
    const nama = file.name.toLowerCase();
    if (nama.endsWith(".xlsx")) {
      const baris = await bacaXlsx(Buffer.from(await file.arrayBuffer())).catch(() => null);
      if (!baris) {
        return NextResponse.json({ error: "File .xlsx tidak bisa dibaca. Pastikan formatnya Excel (.xlsx), bukan .xls lama." }, { status: 400 });
      }
      return imporMonografi(admin, baris);
    }
    if (nama.endsWith(".csv")) {
      return imporDariTeksCsv(admin, await file.text());
    }
    return NextResponse.json({ error: "Format file harus .xlsx (monografi) atau .csv." }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const csv = typeof body?.csv === "string" ? body.csv : "";
  if (!csv.trim()) return NextResponse.json({ error: "File CSV kosong." }, { status: 400 });
  if (new TextEncoder().encode(csv).length > MAKS_BYTE_CSV) {
    return NextResponse.json({ error: "File CSV terlalu besar (maks 1 MB). Pecah jadi beberapa file." }, { status: 413 });
  }
  return imporDariTeksCsv(admin, csv);
}

function imporDariTeksCsv(admin: Admin, csv: string) {
  const baris = parseCsv(csv);
  if (terdeteksiMonografi(baris)) return imporMonografi(admin, baris);
  return imporCsvInternal(admin, baris);
}

/** Baca sheet pertama .xlsx jadi baris sel mentah (string | number | Date | null). */
async function bacaXlsx(buffer: Buffer): Promise<SelMentah[][]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer as unknown as ArrayBuffer);
  const ws = wb.worksheets[0];
  if (!ws) throw new Error("tidak ada sheet");
  const hasil: SelMentah[][] = [];
  ws.eachRow({ includeEmpty: true }, (row) => {
    const sel: SelMentah[] = [];
    row.eachCell({ includeEmpty: true }, (cell) => {
      const v = cell.value;
      if (v === null || v === undefined) sel.push(null);
      else if (v instanceof Date || typeof v === "number" || typeof v === "string") sel.push(v);
      else if (typeof v === "object" && "result" in v) {
        const r = (v as { result?: unknown }).result;
        sel.push(typeof r === "number" || typeof r === "string" || r instanceof Date ? r : null);
      } else if (typeof v === "object" && "richText" in v) {
        sel.push((v as { richText: { text: string }[] }).richText.map((t) => t.text).join(""));
      } else if (typeof v === "object" && "text" in v) {
        sel.push(String((v as { text: unknown }).text ?? ""));
      } else sel.push(String(v));
    });
    hasil.push(sel);
  });
  return hasil;
}

async function imporMonografi(admin: Admin, barisMentah: SelMentah[][]) {
  let hasil;
  try {
    hasil = parseMonografi(barisMentah);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Format monografi tidak dikenali." }, { status: 400 });
  }
  if (hasil.total === 0) {
    return NextResponse.json({ error: "File hanya berisi header, belum ada data penduduk." }, { status: 400 });
  }
  if (hasil.total > MAKS_BARIS_MONOGRAFI) {
    return NextResponse.json(
      { error: `Maksimal ${MAKS_BARIS_MONOGRAFI.toLocaleString("id-ID")} baris per import (file ini ${hasil.total.toLocaleString("id-ID")}). Pecah jadi beberapa file.` },
      { status: 400 },
    );
  }

  const gagal = [...hasil.gagal];
  const boleh = hasil.records.filter((r) => {
    if (dalamWilayah(admin, r)) return true;
    gagal.push({ baris: r.baris, nik: r.nik, alasan: "Di luar wilayah akses Anda." });
    return false;
  });

  // NIK yang sudah ada di database dilewati (tidak ditimpa).
  const nikSudahAda = new Set<string>();
  for (let i = 0; i < boleh.length; i += 500) {
    const potong = boleh.slice(i, i + 500).map((r) => r.nik);
    const ada = await prisma.penduduk.findMany({ where: { nik: { in: potong } }, select: { nik: true } });
    for (const a of ada) nikSudahAda.add(a.nik);
  }
  const baru = boleh.filter((r) => !nikSudahAda.has(r.nik));
  const duplikatDb = boleh.length - baru.length;

  let berhasil = 0;
  for (let i = 0; i < baru.length; i += 500) {
    const potong = baru.slice(i, i + 500).map(({ baris: _baris, ...data }) => data);
    const res = await prisma.penduduk.createMany({ data: potong });
    berhasil += res.count;
  }

  const dilewati = hasil.total - berhasil;
  await catatLog(
    admin.nama, "Import monografi penduduk", "penduduk",
    `${berhasil} berhasil, ${dilewati} dilewati (${duplikatDb} NIK sudah terdaftar, ${gagal.length} baris bermasalah)`,
    admin.userId,
  );
  return NextResponse.json({
    ok: true,
    format: "monografi",
    total: hasil.total,
    berhasil,
    dilewati,
    duplikatDb,
    gagal: gagal.slice(0, MAKS_GAGAL_DITAMPILKAN),
    gagalTotal: gagal.length,
  });
}

async function imporCsvInternal(admin: Admin, baris: string[][]) {
  if (baris.length < 2) return NextResponse.json({ error: "CSV hanya berisi header, belum ada data." }, { status: 400 });
  const header = baris[0].map((h) => h.trim().toLowerCase());
  const indeks = new Map<string, number>();
  for (const kolom of KOLOM_PENDUDUK) {
    const i = header.indexOf(kolom);
    if (i === -1) {
      return NextResponse.json(
        { error: `Kolom "${kolom}" tidak ditemukan di header CSV. Unduh template dulu lalu isi sesuai kolomnya.` },
        { status: 400 },
      );
    }
    indeks.set(kolom, i);
  }
  const data = baris.slice(1);
  if (data.length > MAKS_BARIS_CSV) {
    return NextResponse.json({ error: `Maksimal ${MAKS_BARIS_CSV} baris per import (file ini ${data.length}). Pecah jadi beberapa file.` }, { status: 400 });
  }

  const ambil = (r: string[], kolom: string) => (r[indeks.get(kolom)!] ?? "").trim();
  const gagal: { baris: number; nik: string; alasan: string }[] = [];
  let berhasil = 0;
  const nikDiFile = new Set<string>();

  for (let n = 0; n < data.length; n++) {
    const r = data[n];
    const nomorBaris = n + 2; // +1 header, +1 karena baris CSV mulai dari 1
    const nik = ambil(r, "nik");
    const tolak = (alasan: string) => gagal.push({ baris: nomorBaris, nik: nik || "-", alasan });

    const noKk = ambil(r, "no_kk");
    const namaLengkap = ambil(r, "nama_lengkap");
    const tempatLahir = ambil(r, "tempat_lahir");
    const tanggalLahirRaw = ambil(r, "tanggal_lahir");
    const jenisKelamin = ambil(r, "jenis_kelamin");
    const dusun = ambil(r, "dusun");
    const rw = padWilayah(ambil(r, "rw"));
    const rt = padWilayah(ambil(r, "rt"));
    const alamatLengkap = ambil(r, "alamat_lengkap");

    if (!/^\d{16}$/.test(nik)) { tolak("NIK harus 16 digit angka (cek Excel tidak mengubahnya jadi notasi ilmiah)."); continue; }
    if (!/^\d{16}$/.test(noKk)) { tolak("No. KK harus 16 digit angka."); continue; }
    if (!namaLengkap || !tempatLahir || !alamatLengkap) { tolak("Nama lengkap, tempat lahir, dan alamat wajib diisi."); continue; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalLahirRaw) || Number.isNaN(Date.parse(tanggalLahirRaw))) {
      tolak("Tanggal lahir harus format YYYY-MM-DD (contoh 1990-01-15)."); continue;
    }
    if (!["Laki-laki", "Perempuan"].includes(jenisKelamin)) { tolak('Jenis kelamin harus "Laki-laki" atau "Perempuan".'); continue; }
    if (!wilayahValid(dusun, rw, rt)) {
      tolak(`Kombinasi ${dusun} RW ${rw} RT ${rt} tidak ada di struktur Desa Kasomalang Kulon (3 dusun, 7 RW, 29 RT).`); continue;
    }
    if (!dalamWilayah(admin, { dusun, rw, rt })) { tolak("Di luar wilayah akses Anda."); continue; }
    if (nikDiFile.has(nik)) { tolak("NIK duplikat di dalam file ini."); continue; }
    nikDiFile.add(nik);

    try {
      await prisma.penduduk.create({
        data: {
          nik, noKk, namaLengkap, tempatLahir,
          tanggalLahir: new Date(tanggalLahirRaw + "T00:00:00Z"),
          jenisKelamin,
          agama: ambil(r, "agama") || "-",
          pendidikan: ambil(r, "pendidikan") || "-",
          pekerjaan: ambil(r, "pekerjaan") || "-",
          statusPerkawinan: ambil(r, "status_perkawinan") || "-",
          hubunganKeluarga: ambil(r, "hubungan_keluarga") || "-",
          namaAyah: ambil(r, "nama_ayah") || "-",
          namaIbu: ambil(r, "nama_ibu") || "-",
          dusun, rw, rt, alamatLengkap,
        },
      });
      berhasil += 1;
    } catch {
      tolak("NIK sudah terdaftar di database (tidak ditimpa).");
    }
  }

  await catatLog(admin.nama, "Import CSV penduduk", "penduduk", `${berhasil} berhasil, ${gagal.length} dilewati`, admin.userId);
  return NextResponse.json({
    ok: true, format: "csv", total: data.length, berhasil,
    dilewati: gagal.length, gagal: gagal.slice(0, MAKS_GAGAL_DITAMPILKAN), gagalTotal: gagal.length,
  });
}
