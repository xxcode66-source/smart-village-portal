import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ambilSesi } from "@/lib/auth";
import { catatLog } from "@/lib/rbac";

// Laporan/pengaduan warga. Warga: buat + lihat miliknya. Perangkat: lihat semua + tanggapi.
export async function GET() {
  const sesi = await ambilSesi();
  if (!sesi) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  const laporan = await prisma.laporanWarga.findMany({
    where: sesi.tipe === "warga" ? { nikPelapor: sesi.nik } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return NextResponse.json({ laporan });
}

export async function POST(req: Request) {
  const sesi = await ambilSesi();
  if (!sesi || sesi.tipe !== "warga") return NextResponse.json({ error: "Login warga dulu." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (!b.judul || !b.isi) return NextResponse.json({ error: "Judul dan isi laporan wajib." }, { status: 400 });
  const laporan = await prisma.laporanWarga.create({
    data: {
      nikPelapor: sesi.nik, namaPelapor: sesi.nama,
      kategori: String(b.kategori || "Umum").slice(0, 60),
      judul: String(b.judul).slice(0, 200), isi: String(b.isi).slice(0, 3000),
      lokasi: b.lokasi ? String(b.lokasi).slice(0, 200) : null, status: "BARU",
    },
  });
  return NextResponse.json({ ok: true, laporan });
}

export async function PATCH(req: Request) {
  const sesi = await ambilSesi();
  if (!sesi || sesi.tipe !== "admin") return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (!["BARU", "DIPROSES", "SELESAI", "DITOLAK"].includes(String(b.status)))
    return NextResponse.json({ error: "Status tidak valid." }, { status: 400 });
  const laporan = await prisma.laporanWarga.update({
    where: { id: Number(b.id) },
    data: { status: b.status, tanggapan: b.tanggapan ? String(b.tanggapan).slice(0, 2000) : undefined },
  });
  await catatLog(sesi.nama, `Laporan -> ${b.status}`, "laporan", laporan.judul, sesi.userId);
  return NextResponse.json({ ok: true, laporan });
}
