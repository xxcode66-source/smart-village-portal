import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { filterWilayah, dalamWilayah, catatLog } from "@/lib/rbac";
import { wilayahValid } from "@/lib/wilayah";

/* eslint-disable @typescript-eslint/no-explicit-any */

// PBB v5 (perintah Bos 19 Des 2026): data dummy dulu tapi rapi.
// - GET: daftar SPPT + filter wilayah/status + ringkasan, terfilter
//   wilayah akses akun di server.
// - POST: tambah SPPT (NOP = PBB ID, dusun/RW/RT valid, opsional
//   langsung taut NIK + tagihan awal).
// - PATCH: taut NIK manual & mutasi pemilik A -> B. Pemilik lama
//   tidak dihapus: statusnya RIWAYAT_LAMA, pemilik baru AKTIF,
//   tercatat di audit log. RT/RW/Kadus hanya wilayahnya sendiri,
//   Kades monitoring (tidak bisa mengubah).

const ROLE_UBAH = ["SUPER_ADMIN", "KADUS", "RW", "RT"];
const ALASAN_MUTASI = ["Jual beli", "Waris", "Hibah", "Tukar guling", "Koreksi data", "Lainnya"];

function normalNop(v: unknown): string {
  return String(v ?? "").replace(/\D/g, "");
}

async function pendudukAktif(nik: string) {
  const p = await prisma.penduduk.findUnique({
    where: { nik },
    select: { nik: true, namaLengkap: true, dusun: true, rw: true, rt: true, statusPenduduk: true },
  });
  if (!p) return { error: `NIK ${nik} tidak ditemukan di data penduduk. Daftarkan dulu penduduknya, baru tautkan SPPT-nya.` };
  if (p.statusPenduduk !== "AKTIF")
    return { error: `${p.namaLengkap} berstatus ${p.statusPenduduk}, tidak bisa dijadikan pemilik aktif. Pilih ahli waris/pemilik barunya.` };
  return { penduduk: p };
}

export async function GET(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const sp = new URL(req.url).searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const wilayah = filterWilayah(admin);

  // Filter UI dusun/RW/RT diiris wilayah akses; konflik = kosong jelas.
  const filter: Record<string, string> = {};
  for (const f of ["dusun", "rw", "rt"]) {
    const v = sp.get(f)?.trim();
    if (v) filter[f] = v;
  }
  const konflik = (["dusun", "rw", "rt"] as const).some((f) => filter[f] && wilayah[f] && filter[f] !== wilayah[f]);
  const status = sp.get("status")?.trim() ?? "SEMUA";
  const whereStatus: any =
    status === "BELUM_TERTAUT" ? { kepemilikan: { none: { statusKepemilikan: "AKTIF" } } }
    : status === "TERTAUT" ? { kepemilikan: { some: { statusKepemilikan: "AKTIF" } } }
    : status === "TUNGGAKAN" ? { tagihan: { some: { statusBayar: "BELUM_BAYAR" } } }
    : status === "LUNAS" ? { tagihan: { some: {}, none: { statusBayar: "BELUM_BAYAR" } } }
    : {};

  const where: any = {
    ...filter,
    ...wilayah,
    ...(konflik ? { nop: "__tidak_ada__" } : {}),
    ...whereStatus,
    ...(q
      ? {
          OR: [
            { nop: { contains: q.replace(/\D/g, "") || q } },
            { namaWpSppt: { contains: q } },
            { kepemilikan: { some: { OR: [{ nikPemilik: { contains: q } }, { penduduk: { namaLengkap: { contains: q } } }] } } },
          ],
        }
      : {}),
  };

  const [sppt, totalWilayah, belumTertaut, tunggakanAgg] = await Promise.all([
    prisma.pbbSppt.findMany({
      where,
      include: {
        tagihan: { orderBy: { tahun: "asc" } },
        kepemilikan: {
          orderBy: { statusKepemilikan: "asc" },
          include: { penduduk: { select: { nik: true, namaLengkap: true, dusun: true, rw: true, rt: true, statusPenduduk: true } } },
        },
      },
      orderBy: [{ dusun: "asc" }, { rw: "asc" }, { rt: "asc" }, { nop: "asc" }],
      take: 200,
    }),
    prisma.pbbSppt.count({ where: { ...wilayah } }),
    prisma.pbbSppt.count({ where: { ...wilayah, kepemilikan: { none: { statusKepemilikan: "AKTIF" } } } }),
    prisma.pbbTagihan.aggregate({
      where: { statusBayar: "BELUM_BAYAR", sppt: { ...wilayah } },
      _sum: { nominalPajak: true },
      _count: { _all: true },
    }),
  ]);

  return NextResponse.json({
    sppt,
    role: admin.role,
    namaSaya: admin.nama,
    wilayahSaya: wilayah,
    ringkasan: {
      totalSppt: totalWilayah,
      tertaut: totalWilayah - belumTertaut,
      belumTertaut,
      totalTunggakan: tunggakanAgg._sum.nominalPajak ?? 0,
      tahunTunggakan: tunggakanAgg._count._all,
    },
  });
}

export async function POST(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!ROLE_UBAH.includes(admin.role))
    return NextResponse.json({ error: "Tambah SPPT oleh Super Admin/Kadus/RW/RT wilayahnya. Kades akses monitoring." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const nop = normalNop(b.nop);
  const namaWpSppt = String(b.namaWpSppt ?? "").trim();
  const alamatObjek = String(b.alamatObjek ?? "").trim();
  const dusun = String(b.dusun ?? ""), rw = String(b.rw ?? ""), rt = String(b.rt ?? "");
  const luasBumi = Number(b.luasBumi), luasBangunan = Number(b.luasBangunan ?? 0);
  const nominal = Number(b.nominal);
  const tahunIni = new Date().getFullYear();
  const tahunMulai = Number(b.tahunMulai ?? tahunIni);
  const nikPemilik = String(b.nikPemilik ?? "").replace(/\D/g, "");

  if (nop.length < 10 || nop.length > 30)
    return NextResponse.json({ error: "NOP (PBB ID) harus 10–30 digit angka. Titik/spasi di SPPT boleh diketik, sistem membersihkannya." }, { status: 400 });
  if (!namaWpSppt || !alamatObjek)
    return NextResponse.json({ error: "Nama WP di SPPT dan alamat objek wajib diisi." }, { status: 400 });
  if (!wilayahValid(dusun, rw, rt))
    return NextResponse.json({ error: "Kombinasi dusun/RW/RT tidak ada di struktur Desa Kasomalang Kulon (3 dusun, 7 RW, 29 RT). Pilih dari dropdown." }, { status: 400 });
  if (!dalamWilayah(admin, { dusun, rw, rt }))
    return NextResponse.json({ error: "Di luar wilayah akses Anda. RT hanya bisa menambah SPPT di RT-nya sendiri." }, { status: 403 });
  if (!Number.isInteger(luasBumi) || luasBumi < 0 || !Number.isInteger(luasBangunan) || luasBangunan < 0)
    return NextResponse.json({ error: "Luas bumi/bangunan harus angka bulat ≥ 0 (m²)." }, { status: 400 });
  if (!Number.isInteger(nominal) || nominal <= 0)
    return NextResponse.json({ error: "Nominal PBB per tahun harus lebih dari Rp0." }, { status: 400 });
  if (!Number.isInteger(tahunMulai) || tahunMulai < 2019 || tahunMulai > tahunIni)
    return NextResponse.json({ error: `Tagihan mulai tahun harus 2019–${tahunIni}.` }, { status: 400 });

  let pemilik: any = null;
  if (nikPemilik) {
    if (!/^\d{16}$/.test(nikPemilik))
      return NextResponse.json({ error: "NIK pemilik harus 16 digit, atau kosongkan untuk ditautkan manual nanti." }, { status: 400 });
    const cek = await pendudukAktif(nikPemilik);
    if (cek.error) return NextResponse.json({ error: cek.error }, { status: 400 });
    pemilik = cek.penduduk;
  }

  try {
    const hasil = await prisma.$transaction(async (tx) => {
      const sppt = await tx.pbbSppt.create({
        data: { nop, namaWpSppt, alamatObjek, dusun, rw, rt, luasBumi, luasBangunan },
      });
      if (pemilik) {
        await tx.pbbKepemilikan.create({
          data: {
            nikPemilik: pemilik.nik, nop, statusKepemilikan: "AKTIF",
            keterangan: `Ditautkan saat SPPT ditambah oleh ${admin.nama} (${admin.role}).`,
          },
        });
      }
      for (let tahun = tahunMulai; tahun <= tahunIni; tahun++) {
        await tx.pbbTagihan.create({ data: { nop, tahun, nominalPajak: nominal, statusBayar: "BELUM_BAYAR" } });
      }
      return sppt;
    });
    await catatLog(admin.nama, "Tambah SPPT PBB", "pbb",
      `NOP ${nop} a.n. ${namaWpSppt}, ${dusun} RT ${rt}/RW ${rw}${pemilik ? `, tertaut NIK ${pemilik.nik} (${pemilik.namaLengkap})` : ", belum tertaut NIK"}, tagihan ${tahunMulai}–${tahunIni} @ ${nominal}`,
      admin.userId);
    return NextResponse.json({ ok: true, sppt: hasil, pemilik });
  } catch {
    return NextResponse.json({ error: `NOP ${nop} sudah terdaftar. Cari NOP itu di daftar — jangan buat duplikat, pakai taut/mutasi di kartunya.` }, { status: 409 });
  }
}

export async function PATCH(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!ROLE_UBAH.includes(admin.role))
    return NextResponse.json({ error: "Taut/mutasi SPPT oleh Super Admin/Kadus/RW/RT wilayahnya. Kades akses monitoring." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const aksi = String(b.aksi ?? "");
  const nop = normalNop(b.nop);
  const nikBaru = String(b.nikBaru ?? "").replace(/\D/g, "");
  const alasan = String(b.alasan ?? "").trim();
  const keterangan = String(b.keterangan ?? "").trim();
  const gantiNamaWp = b.gantiNamaWp === true;

  if (!["taut", "mutasi"].includes(aksi))
    return NextResponse.json({ error: "Aksi harus taut atau mutasi." }, { status: 400 });
  if (!/^\d{16}$/.test(nikBaru))
    return NextResponse.json({ error: "NIK pemilik baru harus 16 digit. Cari namanya dulu supaya tidak salah orang." }, { status: 400 });
  if (aksi === "mutasi" && !ALASAN_MUTASI.includes(alasan))
    return NextResponse.json({ error: `Alasan mutasi wajib dipilih: ${ALASAN_MUTASI.join(", ")}.` }, { status: 400 });

  const sppt = await prisma.pbbSppt.findUnique({
    where: { nop },
    include: { kepemilikan: { include: { penduduk: { select: { nik: true, namaLengkap: true } } } } },
  });
  if (!sppt) return NextResponse.json({ error: `NOP ${nop} tidak ditemukan.` }, { status: 404 });
  if (!dalamWilayah(admin, sppt))
    return NextResponse.json({ error: "SPPT ini di luar wilayah akses Anda. RT hanya bisa mengubah SPPT di RT-nya sendiri." }, { status: 403 });

  const cek = await pendudukAktif(nikBaru);
  if (cek.error) return NextResponse.json({ error: cek.error }, { status: 400 });
  const pemilikBaru = cek.penduduk!;

  const aktif = sppt.kepemilikan.filter((k) => k.statusKepemilikan === "AKTIF");
  if (aktif.some((k) => k.nikPemilik === nikBaru))
    return NextResponse.json({ error: `${pemilikBaru.namaLengkap} sudah jadi pemilik aktif NOP ini.` }, { status: 409 });
  if (aksi === "taut" && aktif.length > 0)
    return NextResponse.json({
      error: `NOP ini sudah tertaut ke ${aktif.map((k) => k.penduduk.namaLengkap).join(", ")}. Kalau memang sudah berpindah tangan, pakai tombol Mutasi Pemilik (A → B), bukan taut ulang.`,
    }, { status: 409 });

  const tanggalMutasi = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(new Date());
  const labelAksi = aksi === "mutasi" ? `Mutasi (${alasan})` : "Taut manual";

  await prisma.$transaction(async (tx) => {
    for (const lama of aktif) {
      await tx.pbbKepemilikan.update({
        where: { id: lama.id },
        data: {
          statusKepemilikan: "RIWAYAT_LAMA",
          keterangan: [lama.keterangan, `${labelAksi} ${tanggalMutasi}: berpindah ke ${pemilikBaru.namaLengkap} (NIK ${nikBaru}) dicatat oleh ${admin.nama} (${admin.role}).${keterangan ? ` ${keterangan}` : ""}`]
            .filter(Boolean).join(" "),
        },
      });
    }
    await tx.pbbKepemilikan.upsert({
      where: { nikPemilik_nop: { nikPemilik: nikBaru, nop } },
      update: {
        statusKepemilikan: "AKTIF",
        keterangan: `${labelAksi} ${tanggalMutasi} oleh ${admin.nama} (${admin.role}).${keterangan ? ` ${keterangan}` : ""}`,
      },
      create: {
        nikPemilik: nikBaru, nop, statusKepemilikan: "AKTIF",
        keterangan: `${labelAksi} ${tanggalMutasi} oleh ${admin.nama} (${admin.role}).${keterangan ? ` ${keterangan}` : ""}`,
      },
    });
    if (gantiNamaWp) {
      await tx.pbbSppt.update({ where: { nop }, data: { namaWpSppt: pemilikBaru.namaLengkap } });
    }
  });

  await catatLog(admin.nama, aksi === "mutasi" ? "Mutasi pemilik SPPT" : "Taut NIK SPPT", "pbb",
    `NOP ${nop}: ${aktif.length ? aktif.map((k) => `${k.penduduk.namaLengkap} (${k.nikPemilik})`).join(", ") : "belum tertaut"} -> ${pemilikBaru.namaLengkap} (${nikBaru})${aksi === "mutasi" ? `, alasan ${alasan}` : ""}${gantiNamaWp ? ", nama WP di sistem diganti" : ""}${keterangan ? `. ${keterangan}` : ""}`,
    admin.userId);

  return NextResponse.json({
    ok: true,
    pesan: aksi === "mutasi"
      ? `Mutasi tercatat: NOP ${nop} sekarang milik ${pemilikBaru.namaLengkap}. Pemilik lama jadi riwayat, dan PBB ini muncul di Portal Warga ${pemilikBaru.namaLengkap}.`
      : `SPPT NOP ${nop} tertaut ke ${pemilikBaru.namaLengkap} (NIK ${nikBaru}) dan muncul di Portal Warganya.`,
    pemilikBaru,
  });
}
