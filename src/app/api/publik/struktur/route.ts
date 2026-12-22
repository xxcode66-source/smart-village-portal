import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// v10: struktur organisasi publik. No WA hanya dikirim bila perangkat
// yang bersangkutan mengizinkan tampil (tampilWa).
export async function GET() {
  try {
    const daftar = await prisma.perangkatDesa.findMany({
      where: { isAktif: true },
      orderBy: [{ urutan: "asc" }, { nama: "asc" }],
    });
    return NextResponse.json({
      perangkat: daftar.map((p) => ({
        id: p.id, nama: p.nama, jabatan: p.jabatan, kategori: p.kategori,
        dusun: p.dusun, rw: p.rw, rt: p.rt, fotoUrl: p.fotoUrl,
        noWa: p.tampilWa ? p.noWa : null,
      })),
    });
  } catch {
    return NextResponse.json({ perangkat: [] });
  }
}
