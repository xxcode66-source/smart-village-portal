import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { dalamWilayah, catatLog } from "@/lib/rbac";
import { wilayahValid } from "@/lib/wilayah";
import { KOLOM_PENDUDUK, TEMPLATE_CSV_PENDUDUK, parseCsv } from "@/lib/csv";

const MAKS_BARIS = 500;
const MAKS_BYTE = 1_000_000;

// Unduh template CSV (login perangkat desa).
export async function GET() {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  return new NextResponse(TEMPLATE_CSV_PENDUDUK, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="template-penduduk.csv"',
    },
  });
}

function padWilayah(v: string): string {
  const t = v.trim();
  return /^\d{1,3}$/.test(t) ? t.padStart(3, "0") : t;
}

// Import penduduk dari CSV (Super Admin/Kadus). Baris bermasalah DILEWATI dan
// dilaporkan alasannya — tidak ada data lama yang ditimpa diam-diam.
export async function POST(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!["SUPER_ADMIN", "KADUS"].includes(admin.role)) {
    return NextResponse.json({ error: "Import penduduk hanya Super Admin/Kadus." }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const csv = typeof body?.csv === "string" ? body.csv : "";
  if (!csv.trim()) return NextResponse.json({ error: "File CSV kosong." }, { status: 400 });
  if (new TextEncoder().encode(csv).length > MAKS_BYTE) {
    return NextResponse.json({ error: "File CSV terlalu besar (maks 1 MB). Pecah jadi beberapa file." }, { status: 413 });
  }

  const baris = parseCsv(csv);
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
  if (data.length > MAKS_BARIS) {
    return NextResponse.json({ error: `Maksimal ${MAKS_BARIS} baris per import (file ini ${data.length}). Pecah jadi beberapa file.` }, { status: 400 });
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
  return NextResponse.json({ ok: true, total: data.length, berhasil, dilewati: gagal.length, gagal });
}
