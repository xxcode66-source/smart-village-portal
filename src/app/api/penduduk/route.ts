import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { filterWilayah, dalamWilayah, catatLog } from "@/lib/rbac";
import { wilayahValid } from "@/lib/wilayah";

export async function GET(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const sp = new URL(req.url).searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const wilayah = filterWilayah(admin);
  // Filter UI (dusun/RW/RT/JK/status/pekerjaan/pendidikan) — tetap diiris
  // dengan wilayah akses akun, jadi RT tidak bisa mengintip RT lain lewat filter.
  const filter: Record<string, string> = {};
  for (const f of ["dusun", "rw", "rt", "jenisKelamin", "statusPenduduk", "pekerjaan", "pendidikan", "agama", "statusPerkawinan"]) {
    const v = sp.get(f)?.trim();
    if (v) filter[f] = v;
  }
  // Filter yang bertabrakan dengan wilayah akses (mis. RT Dusun 1 memfilter
  // Dusun 2) menghasilkan kosong yang jelas, bukan diam-diam diabaikan.
  const konflik = (["dusun", "rw", "rt"] as const).some(
    (f) => filter[f] && wilayah[f] && filter[f] !== wilayah[f],
  );
  const where = {
    ...filter,
    ...wilayah,
    ...(konflik ? { nik: "__tidak_ada__" } : {}),
    ...(q ? { OR: [{ nik: { contains: q } }, { namaLengkap: { contains: q } }, { noKk: { contains: q } }] } : {}),
  };
  const [penduduk, total, perDusun] = await Promise.all([
    prisma.penduduk.findMany({
      where,
      orderBy: [{ dusun: "asc" }, { rw: "asc" }, { rt: "asc" }, { namaLengkap: "asc" }],
      take: 300,
    }),
    prisma.penduduk.count({ where }),
    prisma.penduduk.groupBy({ by: ["dusun"], where: { ...wilayah, statusPenduduk: "AKTIF" }, _count: { _all: true } }),
  ]);
  return NextResponse.json({ penduduk, total, perDusun, wilayahSaya: wilayah, role: admin.role, namaSaya: admin.nama });
}

// Tambah penduduk baru: Super Admin/Kadus/RW/RT, wajib di wilayah aksesnya sendiri.
export async function POST(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!["SUPER_ADMIN", "KADUS", "RW", "RT"].includes(admin.role)) return NextResponse.json({ error: "Tambah penduduk oleh Super Admin/Kadus/RW/RT wilayahnya. Kades akses monitoring." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const wajib = ["nik", "noKk", "namaLengkap", "tempatLahir", "tanggalLahir", "jenisKelamin", "dusun", "rw", "rt", "alamatLengkap"];
  for (const f of wajib) if (!b[f]) return NextResponse.json({ error: `Field ${f} wajib diisi.` }, { status: 400 });
  if (!/^\d{16}$/.test(String(b.nik)) || !/^\d{16}$/.test(String(b.noKk))) return NextResponse.json({ error: "NIK dan No. KK harus 16 digit." }, { status: 400 });
  if (!wilayahValid(String(b.dusun), String(b.rw), String(b.rt))) return NextResponse.json({ error: "Kombinasi dusun/RW/RT tidak ada di struktur Desa Kasomalang Kulon (3 dusun, 7 RW, 29 RT)." }, { status: 400 });
  if (!dalamWilayah(admin, { dusun: String(b.dusun), rw: String(b.rw), rt: String(b.rt) })) return NextResponse.json({ error: "Di luar wilayah akses Anda." }, { status: 403 });
  if (!["Laki-laki", "Perempuan"].includes(String(b.jenisKelamin))) return NextResponse.json({ error: 'Jenis kelamin harus "Laki-laki" atau "Perempuan".' }, { status: 400 });
  const tglLahir = new Date(String(b.tanggalLahir));
  if (Number.isNaN(tglLahir.getTime()) || tglLahir.getTime() > Date.now()) return NextResponse.json({ error: "Tanggal lahir tidak valid / di masa depan." }, { status: 400 });
  try {
    const penduduk = await prisma.penduduk.create({
      data: {
        nik: String(b.nik), noKk: String(b.noKk), namaLengkap: String(b.namaLengkap), tempatLahir: String(b.tempatLahir),
        tanggalLahir: tglLahir, jenisKelamin: String(b.jenisKelamin), agama: String(b.agama ?? "-"),
        pendidikan: String(b.pendidikan ?? "-"), pekerjaan: String(b.pekerjaan ?? "-"), statusPerkawinan: String(b.statusPerkawinan ?? "-"),
        hubunganKeluarga: String(b.hubunganKeluarga ?? "-"), namaAyah: String(b.namaAyah ?? "-"), namaIbu: String(b.namaIbu ?? "-"),
        dusun: String(b.dusun), rw: String(b.rw), rt: String(b.rt), alamatLengkap: String(b.alamatLengkap),
      },
    });
    await catatLog(admin.nama, "Tambah penduduk", "penduduk", penduduk.nik, admin.userId);
    return NextResponse.json({ ok: true, penduduk });
  } catch {
    return NextResponse.json({ error: "NIK sudah terdaftar atau data tidak valid." }, { status: 409 });
  }
}
