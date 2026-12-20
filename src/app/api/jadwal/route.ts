import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { catatLog } from "@/lib/rbac";

const KATEGORI = ["RAPAT_DESA", "MUSYAWARAH", "POSYANDU", "KEGIATAN_WARGA", "TENGGAT_SK"];

export async function GET() {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (admin.role === "RT") return NextResponse.json({ error: "Backend RT tidak mengelola jadwal/agenda desa." }, { status: 403 });
  const jadwal = await prisma.jadwalDesa.findMany({ orderBy: { tanggalMulai: "asc" }, take: 100 });
  return NextResponse.json({ jadwal });
}

export async function POST(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (admin.role === "RT") return NextResponse.json({ error: "Backend RT tidak mengelola jadwal/agenda desa." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  if (!b.judulKegiatan || !KATEGORI.includes(String(b.kategori)) || !b.tanggalMulai || !b.lokasi || !b.penanggungJawab) {
    return NextResponse.json({ error: "Judul, kategori, tanggal, lokasi, penanggung jawab wajib diisi." }, { status: 400 });
  }
  const mulai = new Date(b.tanggalMulai);
  const selesai = b.tanggalSelesai ? new Date(b.tanggalSelesai) : new Date(mulai.getTime() + 2 * 36e5);
  const jadwal = await prisma.jadwalDesa.create({
    data: { judulKegiatan: String(b.judulKegiatan), kategori: b.kategori, tanggalMulai: mulai, tanggalSelesai: selesai, lokasi: String(b.lokasi), deskripsi: String(b.deskripsi ?? "") || null, penanggungJawab: String(b.penanggungJawab), isPublik: b.isPublik !== false },
  });
  await catatLog(admin.nama, "Tambah jadwal", "jadwal", jadwal.judulKegiatan, admin.userId);
  return NextResponse.json({ ok: true, jadwal });
}
