import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { filterWilayah, dalamWilayah, catatLog } from "@/lib/rbac";

// v10: bansos dikelola admin (sebelumnya hanya bisa dilihat di profil warga).
// Tambah/ubah/nonaktifkan penerima + catat riwayat penyaluran.
// Tulis: SUPER_ADMIN/KADES/KADUS (dalam wilayah). RT/RW: lihat wilayahnya.
const BOLEH_TULIS = ["SUPER_ADMIN", "KADES", "KADUS"];
const JENIS = ["PBI_KIS", "PKH", "BPNT", "BLT_DD", "RUTILAHU", "LAINNYA"];

export async function GET(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const jenis = searchParams.get("jenis") || "";
  const status = searchParams.get("status") || "SEMUA";
  const wilayah = filterWilayah(admin);
  const daftar = await prisma.bansosWarga.findMany({
    where: {
      ...(jenis && JENIS.includes(jenis) ? { jenisBantuan: jenis as never } : {}),
      ...(status === "AKTIF" ? { statusAktif: true } : status === "NONAKTIF" ? { statusAktif: false } : {}),
      penduduk: {
        ...wilayah,
        ...(q ? { OR: [{ namaLengkap: { contains: q } }, { nik: { contains: q } }] } : {}),
      },
    },
    include: {
      penduduk: { select: { namaLengkap: true, dusun: true, rw: true, rt: true, statusPenduduk: true } },
      penyaluran: { orderBy: { tanggal: "desc" }, take: 24 },
    },
    orderBy: [{ statusAktif: "desc" }, { updatedAt: "desc" }],
    take: 200,
  });
  return NextResponse.json({ daftar, role: admin.role, bolehTulis: BOLEH_TULIS.includes(admin.role) });
}

async function pendudukWilayah(admin: NonNullable<Awaited<ReturnType<typeof wajibAdmin>>>, nik: string) {
  const p = await prisma.penduduk.findUnique({ where: { nik } });
  if (!p) return { error: "NIK tidak ada di data penduduk desa.", status: 404 as const };
  if (!dalamWilayah(admin, p)) return { error: "Penduduk di luar wilayah akses Anda.", status: 403 as const };
  return { penduduk: p };
}

export async function POST(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!BOLEH_TULIS.includes(admin.role))
    return NextResponse.json({ error: "Mengelola bansos hanya Super Admin/Kades/Kadus. RT/RW bisa melihat penerima wilayahnya." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const nik = String(b.nik ?? "").trim();
  if (!/^\d{16}$/.test(nik)) return NextResponse.json({ error: "NIK penerima harus 16 digit." }, { status: 400 });
  if (!JENIS.includes(String(b.jenisBantuan)))
    return NextResponse.json({ error: "Jenis bantuan tidak dikenal." }, { status: 400 });
  const tahunMulai = Math.round(Number(b.tahunMulai));
  if (!Number.isFinite(tahunMulai) || tahunMulai < 2000 || tahunMulai > new Date().getFullYear() + 1)
    return NextResponse.json({ error: "Tahun mulai tidak valid." }, { status: 400 });
  const cek = await pendudukWilayah(admin, nik);
  if ("error" in cek) return NextResponse.json({ error: cek.error }, { status: cek.status });
  const duplikat = await prisma.bansosWarga.findFirst({
    where: { nik, jenisBantuan: b.jenisBantuan as never, statusAktif: true },
  });
  if (duplikat)
    return NextResponse.json({ error: "Warga ini sudah tercatat aktif menerima bantuan jenis yang sama. Nonaktifkan dulu bila mau mencatat ulang." }, { status: 409 });
  const bansos = await prisma.bansosWarga.create({
    data: {
      nik,
      jenisBantuan: b.jenisBantuan as never,
      nomorKartu: b.nomorKartu ? String(b.nomorKartu).slice(0, 60) : null,
      tahunMulai,
      keterangan: b.keterangan ? String(b.keterangan).slice(0, 1000) : null,
      statusAktif: true,
    },
    include: { penduduk: { select: { namaLengkap: true, dusun: true, rw: true, rt: true } }, penyaluran: true },
  });
  await catatLog(admin.nama, "Tambah penerima bansos", "bansos", `${cek.penduduk.namaLengkap} · ${b.jenisBantuan}`, admin.userId);
  return NextResponse.json({ ok: true, bansos });
}

export async function PATCH(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!BOLEH_TULIS.includes(admin.role))
    return NextResponse.json({ error: "Mengelola bansos hanya Super Admin/Kades/Kadus." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const bansos = await prisma.bansosWarga.findUnique({
    where: { id: Number(b.id) },
    include: { penduduk: true },
  });
  if (!bansos) return NextResponse.json({ error: "Data bansos tidak ditemukan." }, { status: 404 });
  if (!dalamWilayah(admin, bansos.penduduk))
    return NextResponse.json({ error: "Penerima di luar wilayah akses Anda." }, { status: 403 });

  const aksi = String(b.aksi ?? "UBAH");
  if (aksi === "CATAT_PENYALURAN") {
    const tanggal = new Date(String(b.tanggal ?? ""));
    if (Number.isNaN(tanggal.getTime()))
      return NextResponse.json({ error: "Tanggal penyaluran wajib valid." }, { status: 400 });
    const bentuk = String(b.bentuk ?? "").trim().slice(0, 60);
    if (!bentuk) return NextResponse.json({ error: "Bentuk penyaluran wajib (mis. Tunai, Sembako, Transfer)." }, { status: 400 });
    const nominal = b.nominal === "" || b.nominal == null ? null : Math.round(Number(b.nominal));
    if (nominal != null && (!Number.isFinite(nominal) || nominal < 0))
      return NextResponse.json({ error: "Nominal tidak valid." }, { status: 400 });
    const penyaluran = await prisma.penyaluranBansos.create({
      data: {
        bansosId: bansos.id,
        tanggal,
        bentuk,
        nominal,
        keterangan: b.keterangan ? String(b.keterangan).slice(0, 1000) : null,
        dicatatOleh: admin.nama,
      },
    });
    await catatLog(admin.nama, "Catat penyaluran bansos", "bansos", `${bansos.penduduk.namaLengkap} · ${bansos.jenisBantuan} · ${bentuk}`, admin.userId);
    return NextResponse.json({ ok: true, penyaluran });
  }

  // UBAH: nomor kartu / tahun / keterangan / aktif-nonaktif.
  const data: Record<string, unknown> = {};
  if ("nomorKartu" in b) data.nomorKartu = b.nomorKartu ? String(b.nomorKartu).slice(0, 60) : null;
  if ("keterangan" in b) data.keterangan = b.keterangan ? String(b.keterangan).slice(0, 1000) : null;
  if ("tahunMulai" in b) {
    const t = Math.round(Number(b.tahunMulai));
    if (!Number.isFinite(t) || t < 2000 || t > new Date().getFullYear() + 1)
      return NextResponse.json({ error: "Tahun mulai tidak valid." }, { status: 400 });
    data.tahunMulai = t;
  }
  if ("statusAktif" in b) data.statusAktif = Boolean(b.statusAktif);
  if ("jenisBantuan" in b) {
    if (!JENIS.includes(String(b.jenisBantuan)))
      return NextResponse.json({ error: "Jenis bantuan tidak dikenal." }, { status: 400 });
    data.jenisBantuan = b.jenisBantuan;
  }
  if (!Object.keys(data).length) return NextResponse.json({ error: "Tidak ada perubahan." }, { status: 400 });
  const updated = await prisma.bansosWarga.update({
    where: { id: bansos.id },
    data: data as never,
    include: {
      penduduk: { select: { namaLengkap: true, dusun: true, rw: true, rt: true } },
      penyaluran: { orderBy: { tanggal: "desc" }, take: 24 },
    },
  });
  await catatLog(
    admin.nama,
    data.statusAktif === false ? "Nonaktifkan bansos" : "Ubah bansos",
    "bansos",
    `${bansos.penduduk.namaLengkap} · ${updated.jenisBantuan}`,
    admin.userId,
  );
  return NextResponse.json({ ok: true, bansos: updated });
}
