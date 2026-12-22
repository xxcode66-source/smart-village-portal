import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibWarga } from "@/lib/auth";
import { koordinatValid } from "@/lib/dispatch";

// Warga mengajukan produk UMKM sendiri -> PENDING, tampil publik setelah admin approve.
export async function POST(req: Request) {
  const warga = await wajibWarga();
  if (!warga) return NextResponse.json({ error: "Login warga dulu." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (!b.namaProduk || !b.noWa || !(Number(b.harga) > 0) || !b.deskripsi)
    return NextResponse.json({ error: "Nama produk, harga, deskripsi, dan nomor WA wajib diisi." }, { status: 400 });
  const penduduk = await prisma.penduduk.findUnique({ where: { nik: warga.nik } });
  if (!penduduk) return NextResponse.json({ error: "Data penduduk tidak ditemukan." }, { status: 404 });
  const gambar = b.gambarUrl ? String(b.gambarUrl) : null;
  if (gambar && (!gambar.startsWith("data:image/") || gambar.length > 900_000))
    return NextResponse.json({ error: "Foto produk harus gambar hasil upload dan tidak terlalu besar. Pakai foto lebih kecil." }, { status: 400 });
  const produk = await prisma.produkUmkm.create({
    data: {
      namaProduk: String(b.namaProduk).slice(0, 160),
      kategori: String(b.kategori || "Lainnya").slice(0, 60),
      harga: Math.round(Number(b.harga)),
      satuan: String(b.satuan || "pcs").slice(0, 30),
      stok: b.stok === "" || b.stok == null || !Number.isFinite(Number(b.stok)) ? null : Math.max(0, Math.round(Number(b.stok))),
      deskripsi: String(b.deskripsi).slice(0, 2000),
      gambarUrl: gambar,
      namaPenjual: penduduk.namaLengkap,
      nikPenjual: warga.nik,
      dusun: penduduk.dusun, rw: penduduk.rw, rt: penduduk.rt,
      noWa: String(b.noWa).replace(/[^\d+]/g, "").slice(0, 20),
      latToko: koordinatValid(b.latToko, b.lngToko)?.lat ?? null,
      lngToko: koordinatValid(b.latToko, b.lngToko)?.lng ?? null,
      status: "PENDING",
    },
  });
  return NextResponse.json({ ok: true, produk });
}
