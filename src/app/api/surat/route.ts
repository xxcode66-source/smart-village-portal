import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ambilSesi, wajibAdmin } from "@/lib/auth";
import { filterWilayah, dalamWilayah, catatLog } from "@/lib/rbac";
import { templateById, PEJABAT } from "@/lib/template-surat";
import { buatKodeTiket, buatKodeVerifikasi, lengkapiKodeSurat } from "@/lib/kode";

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
  const terbit = await prisma.suratKeluar.findMany({
    where: { kodeKlasifikasi: kode, nomorSurat: { endsWith: `/${tahun}` } },
    select: { nomorSurat: true },
  });
  const maks = terbit.reduce((m, x) => Math.max(m, Number(String(x.nomorSurat).split("/")[0]) || 0), 0);
  return `${String(maks + 1).padStart(3, "0")}/${kode}/${ROMAWI[new Date().getMonth()]}/${tahun}`;
}

export async function GET() {
  const admin = await wajibAdmin();
  await lengkapiKodeSurat().catch(() => {});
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
        kodeTiket: buatKodeTiket("SRT"),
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
          kodeTiket: buatKodeTiket("SRT"), kodeVerifikasi: buatKodeVerifikasi(),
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

// PATCH v9 — tiga jalur:
// 1. Admin (non-RT) ubah status: DIAJUKAN_WARGA/DIPROSES -> DIPROSES /
//    SELESAI (+nomor) / PERLU_PERBAIKAN / DITOLAK. Perbaikan & tolak WAJIB
//    alasan (catatanAdmin, terlihat warga). SELESAI & DITOLAK itu final:
//    tidak bisa diubah/diedit lagi.
// 2. Admin (non-RT) EDIT isian surat sebelum final (takut ada yang salah
//    ketik): field template + perihal/keperluan. Tercatat siapa/kapan/field
//    apa di riwayatEdit — tidak ada perubahan diam-diam.
// 3. Warga kirim ulang setelah PERLU_PERBAIKAN: betulkan field-nya (foto
//    KTP/KK boleh diganti, boleh pakai yang lama), status balik
//    DIAJUKAN_WARGA. Warga hanya suratnya sendiri.
const TRANSISI: Record<string, string[]> = {
  DIAJUKAN_WARGA: ["DIPROSES", "SELESAI", "PERLU_PERBAIKAN", "DITOLAK"],
  DIPROSES: ["SELESAI", "PERLU_PERBAIKAN", "DITOLAK"],
  PERLU_PERBAIKAN: ["DIPROSES", "DITOLAK"],
};

type IsiSurat = {
  keperluan?: string; isi?: string; catatan?: string;
  template?: { templateId: string; nilai: Record<string, string>; penandatangan: { jabatan: string; nama: string }; tanggalSurat: string };
  riwayatEdit?: { oleh: string; peran: string; pada: string; field: string[] }[];
  riwayatStatus?: { status: string; oleh: string; pada: string; catatan?: string }[];
  [k: string]: unknown;
};

/** Gabung nilai edit ke isi surat; hanya field template yang dikenal. */
function gabungNilai(isi: IsiSurat, nilaiBaru: Record<string, unknown>) {
  const tpl = isi.template ? templateById(isi.template.templateId) : undefined;
  const fieldDiubah: string[] = [];
  if (isi.template && tpl) {
    const nilai = { ...isi.template.nilai };
    for (const fld of tpl.fields) {
      if (fld.kunci in nilaiBaru) {
        const v = String(nilaiBaru[fld.kunci] ?? "").slice(0, 4000);
        if (v !== (nilai[fld.kunci] ?? "")) { nilai[fld.kunci] = v; fieldDiubah.push(fld.label); }
      }
    }
    const kurang = tpl.fields.filter((fld) => fld.wajib && !(nilai[fld.kunci] ?? "").trim());
    if (kurang.length) return { error: `Field wajib tidak boleh kosong: ${kurang.map((k) => k.label).join(", ")}.` };
    return { isi: { ...isi, template: { ...isi.template, nilai } }, fieldDiubah };
  }
  return { isi, fieldDiubah };
}

export async function PATCH(req: Request) {
  const sesi = await ambilSesi();
  if (!sesi) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const surat = await prisma.suratKeluar.findUnique({ where: { id: Number(body.id) }, include: { pemohon: true } });
  if (!surat) return NextResponse.json({ error: "Surat tidak ditemukan." }, { status: 404 });
  const isi = (surat.isiSuratJson ?? {}) as IsiSurat;

  // --- Jalur warga: kirim ulang setelah diminta perbaikan ---
  if (sesi.tipe === "warga") {
    if (surat.nikPemohon !== sesi.nik) return NextResponse.json({ error: "Ini bukan surat Anda." }, { status: 403 });
    if (surat.statusPengajuan !== "PERLU_PERBAIKAN")
      return NextResponse.json({ error: "Surat ini tidak sedang diminta perbaikan, jadi tidak bisa diubah dari portal warga." }, { status: 409 });
    const nilaiBaru = (body.nilai && typeof body.nilai === "object" ? body.nilai : {}) as Record<string, unknown>;
    if ("nik" in nilaiBaru) nilaiBaru.nik = sesi.nik; // NIK pemohon terkunci ke akunnya
    const gabung = gabungNilai(isi, nilaiBaru);
    if (gabung.error) return NextResponse.json({ error: gabung.error }, { status: 400 });
    const fotoKtp = body.fotoKtp ? String(body.fotoKtp) : surat.fotoKtp;
    const fotoKk = body.fotoKk ? String(body.fotoKk) : surat.fotoKk;
    if (!fotoValid(fotoKtp) || !fotoValid(fotoKk))
      return NextResponse.json({ error: "Foto KTP dan foto KK wajib ada. Upload ulang bila foto sebelumnya bermasalah." }, { status: 400 });
    const isiBaru: IsiSurat = {
      ...gabung.isi,
      riwayatStatus: [...(isi.riwayatStatus ?? []), { status: "DIAJUKAN_WARGA", oleh: `${sesi.nama} (warga, kirim ulang)`, pada: new Date().toISOString(), catatan: surat.catatanAdmin ?? undefined }],
    };
    const updated = await prisma.suratKeluar.update({
      where: { id: surat.id },
      data: { statusPengajuan: "DIAJUKAN_WARGA", catatanAdmin: null, isiSuratJson: isiBaru as never, fotoKtp, fotoKk },
    });
    return NextResponse.json({ ok: true, surat: tanpaFoto(updated as unknown as Record<string, unknown>) });
  }

  // --- Jalur admin ---
  const admin = sesi;
  if (admin.role === "RT") return NextResponse.json({ error: "Backend RT hanya melihat riwayat surat warganya." }, { status: 403 });
  const bolehAkses = surat.pemohon
    ? dalamWilayah(admin, surat.pemohon) || surat.createdBy === admin.userId
    : surat.createdBy === admin.userId || ["SUPER_ADMIN", "KADES"].includes(admin.role);
  if (!bolehAkses) return NextResponse.json({ error: "Di luar wilayah akses Anda." }, { status: 403 });
  const final = ["SELESAI", "DITOLAK"].includes(surat.statusPengajuan);

  // Edit isian oleh admin (sebelum final).
  if (body.edit && typeof body.edit === "object") {
    if (final) return NextResponse.json({ error: `Surat sudah ${surat.statusPengajuan} (final), tidak bisa diedit. Buat surat baru bila perlu koreksi resmi.` }, { status: 409 });
    const edit = body.edit as Record<string, unknown>;
    const nilaiBaru = (edit.nilai && typeof edit.nilai === "object" ? edit.nilai : {}) as Record<string, unknown>;
    const gabung = gabungNilai(isi, nilaiBaru);
    if (gabung.error) return NextResponse.json({ error: gabung.error }, { status: 400 });
    const isiBaru: IsiSurat = { ...gabung.isi };
    const fieldDiubah = [...(gabung.fieldDiubah ?? [])];
    if (typeof edit.keperluan === "string" && edit.keperluan !== (isi.keperluan ?? "")) {
      isiBaru.keperluan = edit.keperluan.slice(0, 2000); fieldDiubah.push("Keperluan");
    }
    if (typeof edit.isi === "string" && edit.isi !== (isi.isi ?? "")) {
      isiBaru.isi = edit.isi.slice(0, 8000); fieldDiubah.push("Isi surat");
    }
    let perihal = surat.perihal;
    if (typeof edit.perihal === "string" && edit.perihal.trim() && edit.perihal.trim() !== surat.perihal) {
      perihal = edit.perihal.trim().slice(0, 200); fieldDiubah.push("Perihal");
    }
    if (!fieldDiubah.length) return NextResponse.json({ error: "Tidak ada perubahan untuk disimpan." }, { status: 400 });
    isiBaru.riwayatEdit = [...(isi.riwayatEdit ?? []), { oleh: admin.nama, peran: admin.role, pada: new Date().toISOString(), field: fieldDiubah }];
    const updated = await prisma.suratKeluar.update({
      where: { id: surat.id },
      data: { perihal, isiSuratJson: isiBaru as never, terakhirDieditOleh: admin.nama, terakhirDieditPada: new Date() },
    });
    await catatLog(admin.nama, "Edit isian surat", "surat", `#${surat.id} ${surat.jenisSurat}: ${fieldDiubah.join(", ")}`, admin.userId);
    return NextResponse.json({ ok: true, surat: updated, fieldDiubah });
  }

  // Ubah status.
  const status = String(body.status ?? "");
  const catatan = String(body.catatan ?? "").trim().slice(0, 1000);
  if (!TRANSISI[surat.statusPengajuan]?.includes(status))
    return NextResponse.json({
      error: final
        ? `Surat sudah ${surat.statusPengajuan} (final), statusnya tidak bisa diubah lagi.`
        : `Status ${surat.statusPengajuan} tidak bisa langsung jadi ${status || "(kosong)"}.`,
    }, { status: 409 });
  if (["PERLU_PERBAIKAN", "DITOLAK"].includes(status) && catatan.length < 3)
    return NextResponse.json({ error: status === "DITOLAK" ? "Tolak wajib pakai alasan yang jelas untuk warga." : "Minta perbaikan wajib pakai catatan: apa yang harus dibetulkan warga." }, { status: 400 });

  const isiBaru: IsiSurat = {
    ...isi,
    riwayatStatus: [...(isi.riwayatStatus ?? []), { status, oleh: admin.nama, pada: new Date().toISOString(), ...(catatan ? { catatan } : {}) }],
  };
  // Retry bila nomor bentrok (dua operator menyelesaikan bersamaan).
  for (let coba = 0; coba < 5; coba++) {
    try {
      const updated = await prisma.suratKeluar.update({
        where: { id: surat.id },
        data: {
          statusPengajuan: status as never,
          catatanAdmin: ["PERLU_PERBAIKAN", "DITOLAK"].includes(status) ? catatan : null,
          isiSuratJson: isiBaru as never,
          nomorSurat: status === "SELESAI" && !surat.nomorSurat ? await nomorBerikutnya(surat.kodeKlasifikasi) : surat.nomorSurat,
          kodeTiket: surat.kodeTiket ?? buatKodeTiket("SRT"),
          kodeVerifikasi: status === "SELESAI" ? surat.kodeVerifikasi ?? buatKodeVerifikasi() : surat.kodeVerifikasi,
          createdBy: surat.createdBy ?? admin.userId,
        },
      });
      await catatLog(admin.nama, `Surat -> ${status}`, "surat", updated.nomorSurat ?? `#${updated.id}${catatan ? `: ${catatan}` : ""}`, admin.userId);
      return NextResponse.json({ ok: true, surat: updated });
    } catch (e: unknown) {
      if (status !== "SELESAI" || coba === 4) throw e;
    }
  }
  return NextResponse.json({ error: "Gagal membuat nomor surat, coba lagi." }, { status: 500 });
}
