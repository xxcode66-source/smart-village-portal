import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Konten publik portal: profil/visi-misi, berita, galeri, marketplace.
// Hanya yang publik/disetujui. NIK penjual tidak pernah dikirim ke publik.
export async function GET() {
  try {
    const [profil, berita, galeri, produk] = await Promise.all([
      prisma.profilDesa.findUnique({ where: { id: 1 } }),
      prisma.beritaDesa.findMany({ where: { isPublik: true }, orderBy: { createdAt: "desc" }, take: 12 }),
      prisma.galeriDesa.findMany({ where: { isPublik: true }, orderBy: { createdAt: "desc" }, take: 12 }),
      prisma.produkUmkm.findMany({
        where: { status: "DISETUJUI" },
        orderBy: { createdAt: "desc" },
        take: 24,
        select: {
          id: true, namaProduk: true, kategori: true, harga: true, satuan: true, stok: true,
          deskripsi: true, gambarUrl: true, namaPenjual: true, dusun: true, rw: true, rt: true,
          noWa: true, latToko: true, lngToko: true, createdAt: true,
        },
      }),
    ]);
    return NextResponse.json({ profil, berita, galeri, produk });
  } catch {
    return NextResponse.json({ error: "Database belum terhubung." }, { status: 503 });
  }
}
