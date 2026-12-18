import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { filterWilayah, dalamWilayah, catatLog } from "@/lib/rbac";
import { wilayahValid } from "@/lib/wilayah";

export async function GET(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  const wilayah = filterWilayah(admin);
  const penduduk = await prisma.penduduk.findMany({
    where: {
      ...wilayah,
      ...(q ? { OR: [{ nik: { contains: q } }, { namaLengkap: { contains: q } }, { noKk: { contains: q } }] } : {}),
    },
    orderBy: [{ dusun: "asc" }, { rw: "asc" }, { rt: "asc" }, { namaLengkap: "asc" }],
    take: 200,
  });
  return NextResponse.json({ penduduk, wilayahSaya: wilayah, role: admin.role });
}

// Tambah penduduk baru (Super Admin/Kadus, dan harus di wilayahnya).
export async function POST(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!["SUPER_ADMIN", "KADUS"].includes(admin.role)) return NextResponse.json({ error: "Tambah penduduk hanya Super Admin/Kadus." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const wajib = ["nik", "noKk", "namaLengkap", "tempatLahir", "tanggalLahir", "jenisKelamin", "dusun", "rw", "rt", "alamatLengkap"];
  for (const f of wajib) if (!b[f]) return NextResponse.json({ error: `Field ${f} wajib diisi.` }, { status: 400 });
  if (!/^\d{16}$/.test(String(b.nik)) || !/^\d{16}$/.test(String(b.noKk))) return NextResponse.json({ error: "NIK dan No. KK harus 16 digit." }, { status: 400 });
  if (!wilayahValid(String(b.dusun), String(b.rw), String(b.rt))) return NextResponse.json({ error: "Kombinasi dusun/RW/RT tidak ada di struktur Desa Kasomalang Kulon (3 dusun, 7 RW, 29 RT)." }, { status: 400 });
  if (!dalamWilayah(admin, { dusun: String(b.dusun), rw: String(b.rw), rt: String(b.rt) })) return NextResponse.json({ error: "Di luar wilayah akses Anda." }, { status: 403 });
  try {
    const penduduk = await prisma.penduduk.create({
      data: {
        nik: String(b.nik), noKk: String(b.noKk), namaLengkap: String(b.namaLengkap), tempatLahir: String(b.tempatLahir),
        tanggalLahir: new Date(b.tanggalLahir), jenisKelamin: String(b.jenisKelamin), agama: String(b.agama ?? "-"),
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
