import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { catatLog } from "@/lib/rbac";

// v10: kelola struktur organisasi + foto perangkat desa.
// Tulis: SUPER_ADMIN/KADES/KADUS. Lihat: semua perangkat.
const BOLEH_TULIS = ["SUPER_ADMIN", "KADES", "KADUS"];
const KATEGORI = ["KADES", "SEKDES", "KAUR_KASI", "KADUS", "RW", "RT", "LAINNYA"];

function gambarValid(v: unknown): string | null {
  const s = v ? String(v) : "";
  return (s.startsWith("data:image/") || s.startsWith("https://")) && s.length <= 900_000 ? s : null;
}

function bersihkan(b: Record<string, unknown>) {
  return {
    nama: String(b.nama ?? "").trim().slice(0, 120),
    jabatan: String(b.jabatan ?? "").trim().slice(0, 120),
    kategori: KATEGORI.includes(String(b.kategori)) ? String(b.kategori) : "LAINNYA",
    dusun: b.dusun ? String(b.dusun).slice(0, 80) : null,
    rw: b.rw ? String(b.rw).padStart(3, "0").slice(0, 10) : null,
    rt: b.rt ? String(b.rt).padStart(3, "0").slice(0, 10) : null,
    noWa: b.noWa ? String(b.noWa).replace(/[^+\d]/g, "").slice(0, 20) : null,
    tampilWa: Boolean(b.tampilWa),
    fotoUrl: gambarValid(b.fotoUrl),
    urutan: Number.isFinite(Number(b.urutan)) ? Math.round(Number(b.urutan)) : 0,
    isAktif: b.isAktif !== false,
  };
}

export async function GET() {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const daftar = await prisma.perangkatDesa.findMany({ orderBy: [{ urutan: "asc" }, { nama: "asc" }] });
  return NextResponse.json({ daftar, role: admin.role, bolehTulis: BOLEH_TULIS.includes(admin.role) });
}

export async function POST(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!BOLEH_TULIS.includes(admin.role))
    return NextResponse.json({ error: "Mengelola struktur organisasi hanya Super Admin/Kades/Kadus." }, { status: 403 });
  const data = bersihkan(await req.json().catch(() => ({})));
  if (!data.nama || !data.jabatan)
    return NextResponse.json({ error: "Nama dan jabatan perangkat wajib diisi." }, { status: 400 });
  const perangkat = await prisma.perangkatDesa.create({ data });
  await catatLog(admin.nama, "Tambah perangkat desa", "struktur", `${data.nama} · ${data.jabatan}`, admin.userId);
  return NextResponse.json({ ok: true, perangkat });
}

export async function PATCH(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!BOLEH_TULIS.includes(admin.role))
    return NextResponse.json({ error: "Mengelola struktur organisasi hanya Super Admin/Kades/Kadus." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const ada = await prisma.perangkatDesa.findUnique({ where: { id: Number(b.id) } });
  if (!ada) return NextResponse.json({ error: "Perangkat tidak ditemukan." }, { status: 404 });
  const data = bersihkan({ ...ada, ...b, fotoUrl: "fotoUrl" in b ? b.fotoUrl : ada.fotoUrl });
  if (!data.nama || !data.jabatan)
    return NextResponse.json({ error: "Nama dan jabatan perangkat wajib diisi." }, { status: 400 });
  const perangkat = await prisma.perangkatDesa.update({ where: { id: ada.id }, data });
  await catatLog(admin.nama, "Ubah perangkat desa", "struktur", `${data.nama} · ${data.jabatan}`, admin.userId);
  return NextResponse.json({ ok: true, perangkat });
}

export async function DELETE(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!BOLEH_TULIS.includes(admin.role))
    return NextResponse.json({ error: "Mengelola struktur organisasi hanya Super Admin/Kades/Kadus." }, { status: 403 });
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "ID wajib." }, { status: 400 });
  const ada = await prisma.perangkatDesa.findUnique({ where: { id } });
  if (!ada) return NextResponse.json({ error: "Perangkat tidak ditemukan." }, { status: 404 });
  await prisma.perangkatDesa.delete({ where: { id } });
  await catatLog(admin.nama, "Hapus perangkat desa", "struktur", `${ada.nama} · ${ada.jabatan}`, admin.userId);
  return NextResponse.json({ ok: true });
}
