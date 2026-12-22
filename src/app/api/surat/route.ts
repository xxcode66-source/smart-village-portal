import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ambilSesi, wajibAdmin } from "@/lib/auth";
import { filterWilayah, dalamWilayah, catatLog } from "@/lib/rbac";
import { templateById, PEJABAT } from "@/lib/template-surat";

/** Foto KTP/KK privat: RT & warga hanya menerima penanda ada/tidak, bukan fotonya. */
function tanpaFoto(surat: Record<string, unknown>) {
  const { fotoKtp, fotoKk, ...sisa } = surat;
  return { ...sisa, adaFotoKtp: Boolean(fotoKtp), adaFotoKk: Boolean(fotoKk) };
}
function fotoValid(v: unknown) {
  return typeof v === "string" && v.startsWith("data:image/") && v.length <= 900_000;
}

const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/** Nomor urut per kode klasifikasi per tahun: 001/470/I/2026 */
async function nomorBerikutnya(kode: string) {
  const tahun = new Date().getFullYear();
  const jumlah = await prisma.suratKeluar.count({
    where: { kodeKlasifikasi: kode, nomorSurat: { not: null }, createdAt: { gte: new Date(`${tahun}-01-01`) } },
  });
  return `${String(jumlah + 1).padStart(3, "0")}/${kode}/${ROMAWI[new Date().getMonth()]}/${tahun}`;
}

export async function GET() {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const wilayah = filterWilayah(admin);
  const surat = await prisma.suratKeluar.findMany({
    // RT: HANYA riwayat surat warga RT-nya (read-only). Role wilayah lain
    // tetap bisa melihat surat yang ia buat sendiri.
    where: admin.role === "RT"
      ? { pemohon: wilayah }
      : Object.keys(wilayah).length ? { OR: [{ pemohon: wilayah }, { createdBy: admin.userId }] } : {},
    include: { pemohon: { select: { nik: true, namaLengkap: true, dusun: true, rw: true, rt: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  // RT hanya riwayat: foto KTP/KK warga tidak ikut terkirim ke backend RT.
  const tampil = admin.role === "RT" ? surat.map((x) => tanpaFoto(x as unknown as Record<string, unknown>)) : surat;
  return NextResponse.json({ surat: tampil, role: admin.role, wilayah });
}

// POST: admin membuat surat (nomor langsung terbit) ATAU warga mengajukan (tanpa nomor).
export async function POST(req: Request) {
  const sesi = await ambilSesi();
  if (!sesi) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const jenisSurat = String(body.jenisSurat ?? "").trim();
  const perihal = String(body.perihal ?? "").trim();
  if (!jenisSurat || !perihal) return NextResponse.json({ error: "Jenis surat dan perihal wajib diisi." }, { status: 400 });
  const kode = String(body.kodeKlasifikasi ?? "470").trim() || "470";
  // Data template surat (src/lib/template-surat.ts) disimpan apa adanya di
  // isiSuratJson supaya preview/cetak bisa dirender ulang persis.
  const template = body.template && typeof body.template === "object" ? {
    templateId: String(body.template.templateId ?? "").slice(0, 60),
    nilai: Object.fromEntries(
      Object.entries(body.template.nilai ?? {}).slice(0, 60)
        .map(([k, v]) => [String(k).slice(0, 60), String(v ?? "").slice(0, 4000)]),
    ),
    penandatangan: {
      jabatan: String(body.template.penandatangan?.jabatan ?? "Kepala Desa").slice(0, 60),
      nama: String(body.template.penandatangan?.nama ?? "").slice(0, 120),
    },
    tanggalSurat: String(body.template.tanggalSurat ?? "").slice(0, 10),
  } : null;

  if (sesi.tipe === "warga") {
    // v8: SEMUA surat warga (termasuk Keterangan Tanah) memakai form template
    // yang sama seperti admin, diisi warga sendiri, WAJIB foto KTP + KK.
    const tpl = template ? templateById(template.templateId) : undefined;
    if (!tpl || !tpl.untukWarga)
      return NextResponse.json({ error: "Pilih jenis surat dari daftar template, lalu isi formnya seperti di admin." }, { status: 400 });
    const kurang = tpl.fields.filter((fld) => fld.wajib && !(template!.nilai[fld.kunci] ?? "").trim());
    if (kurang.length)
      return NextResponse.json({ error: `Field wajib belum diisi: ${kurang.map((k) => k.label).join(", ")}.` }, { status: 400 });
    if (!fotoValid(body.fotoKtp) || !fotoValid(body.fotoKk))
      return NextResponse.json({ error: "Foto KTP dan foto KK wajib diupload untuk semua pengajuan surat warga." }, { status: 400 });
    const surat = await prisma.suratKeluar.create({
      data: {
        kodeKlasifikasi: tpl.kodeKlasifikasi, jenisSurat: tpl.nama, nikPemohon: sesi.nik,
        perihal: perihal || tpl.nama,
        isiSuratJson: {
          keperluan: String(body.keperluan ?? template!.nilai.keperluan ?? ""),
          catatan: String(body.catatan ?? ""),
          template: {
            ...template!,
            penandatangan: {
              jabatan: tpl.penandatangan,
              nama: tpl.penandatangan === "Kepala Desa" ? PEJABAT.kepalaDesa : PEJABAT.sekretarisDesa,
            },
            tanggalSurat: template!.tanggalSurat || new Date().toISOString().slice(0, 10),
          },
        },
        fotoKtp: String(body.fotoKtp), fotoKk: String(body.fotoKk),
        statusPengajuan: "DIAJUKAN_WARGA",
      },
    });
    return NextResponse.json({ ok: true, surat: tanpaFoto(surat as unknown as Record<string, unknown>) });
  }

  if (sesi.role === "RT") return NextResponse.json({ error: "Backend RT hanya melihat riwayat surat warganya — penerbitan surat oleh perangkat desa." }, { status: 403 });
  const nikPemohon = body.nikPemohon ? String(body.nikPemohon) : null;
  if (nikPemohon && !/^\d{16}$/.test(nikPemohon)) return NextResponse.json({ error: "NIK pemohon harus 16 digit." }, { status: 400 });
  if (nikPemohon) {
    const pemohon = await prisma.penduduk.findUnique({ where: { nik: nikPemohon } });
    if (!pemohon) return NextResponse.json({ error: "NIK pemohon tidak ada di data penduduk." }, { status: 400 });
    if (!dalamWilayah(sesi, pemohon)) return NextResponse.json({ error: "Pemohon di luar wilayah akses Anda." }, { status: 403 });
  }
  // Retry bila nomor bentrok (dua operator bersamaan).
  for (let coba = 0; coba < 5; coba++) {
    try {
      const surat = await prisma.suratKeluar.create({
        data: {
          nomorSurat: await nomorBerikutnya(kode), kodeKlasifikasi: kode, jenisSurat, nikPemohon, perihal,
          isiSuratJson: { keperluan: String(body.keperluan ?? ""), isi: String(body.isi ?? ""), ...(template ? { template } : {}) },
          statusPengajuan: "SELESAI", createdBy: sesi.userId,
        },
      });
      await catatLog(sesi.nama, "Terbitkan surat", "surat", surat.nomorSurat ?? "", sesi.userId);
      return NextResponse.json({ ok: true, surat });
    } catch (e: unknown) {
      if (coba === 4) throw e;
    }
  }
  return NextResponse.json({ error: "Gagal membuat nomor surat, coba lagi." }, { status: 500 });
}

// PATCH: admin memproses pengajuan warga (DIPROSES/SELESAI + nomor terbit saat selesai).
export async function PATCH(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (admin.role === "RT") return NextResponse.json({ error: "Backend RT hanya melihat riwayat surat warganya." }, { status: 403 });
  const { id, status } = await req.json().catch(() => ({}));
  if (!["DIPROSES", "SELESAI"].includes(String(status))) return NextResponse.json({ error: "Status tidak valid." }, { status: 400 });
  const surat = await prisma.suratKeluar.findUnique({ where: { id: Number(id) }, include: { pemohon: true } });
  if (!surat) return NextResponse.json({ error: "Surat tidak ditemukan." }, { status: 404 });
  if (surat.pemohon && !dalamWilayah(admin, surat.pemohon) && surat.createdBy !== admin.userId) {
    return NextResponse.json({ error: "Di luar wilayah akses Anda." }, { status: 403 });
  }
  const updated = await prisma.suratKeluar.update({
    where: { id: surat.id },
    data: {
      statusPengajuan: status,
      nomorSurat: status === "SELESAI" && !surat.nomorSurat ? await nomorBerikutnya(surat.kodeKlasifikasi) : surat.nomorSurat,
      createdBy: surat.createdBy ?? admin.userId,
    },
  });
  await catatLog(admin.nama, `Surat -> ${status}`, "surat", updated.nomorSurat ?? `#${updated.id}`, admin.userId);
  return NextResponse.json({ ok: true, surat: updated });
}
