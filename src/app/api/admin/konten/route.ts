import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { catatLog } from "@/lib/rbac";

// Kelola konten publik: profil desa (visi misi), berita, galeri, moderasi marketplace.
export async function GET() {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (admin.role === "RT") return NextResponse.json({ error: "Backend RT tidak mengelola berita, galeri, dan marketplace." }, { status: 403 });
  const [profil, berita, galeri, produk] = await Promise.all([
    prisma.profilDesa.findUnique({ where: { id: 1 } }),
    prisma.beritaDesa.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.galeriDesa.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.produkUmkm.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 100 }),
  ]);
  return NextResponse.json({ profil, berita, galeri, produk, role: admin.role });
}

// Gambar hanya data URL hasil kompres browser atau https — skema lain
// (javascript:, data:text/html, dll) tidak disimpan.
function gambarValid(v: unknown): string | null {
  const s = v ? String(v) : "";
  return (s.startsWith("data:image/") || s.startsWith("https://")) && s.length <= 900_000 ? s : null;
}

function bolehKelola(role: string) {
  return ["SUPER_ADMIN", "KADES", "KADUS"].includes(role);
}

export async function POST(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!bolehKelola(admin.role)) return NextResponse.json({ error: "Kelola konten hanya Super Admin/Kades/Kadus." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const tipe = String(b.tipe ?? "");
  try {
    if (tipe === "berita") {
      if (!b.judul || !b.isi) return NextResponse.json({ error: "Judul dan isi berita wajib." }, { status: 400 });
      const berita = await prisma.beritaDesa.create({
        data: {
          judul: String(b.judul).slice(0, 200),
          ringkasan: String(b.ringkasan || String(b.isi).slice(0, 180)).slice(0, 400),
          isi: String(b.isi), kategori: String(b.kategori || "Umum").slice(0, 60),
          gambarUrl: gambarValid(b.gambarUrl),
          penulis: admin.nama, isPublik: b.isPublik !== false,
        },
      });
      await catatLog(admin.nama, "Tambah berita", "konten", berita.judul, admin.userId);
      return NextResponse.json({ ok: true, berita });
    }
    if (tipe === "galeri") {
      if (!b.judul) return NextResponse.json({ error: "Judul galeri wajib." }, { status: 400 });
      const galeri = await prisma.galeriDesa.create({
        data: {
          judul: String(b.judul).slice(0, 200), deskripsi: b.deskripsi ? String(b.deskripsi).slice(0, 400) : null,
          kategori: String(b.kategori || "Kegiatan").slice(0, 60),
          gambarUrl: gambarValid(b.gambarUrl), isPublik: b.isPublik !== false,
        },
      });
      await catatLog(admin.nama, "Tambah galeri", "konten", galeri.judul, admin.userId);
      return NextResponse.json({ ok: true, galeri });
    }
    if (tipe === "produk") {
      if (!b.namaProduk || !b.namaPenjual || !b.noWa || !(Number(b.harga) > 0))
        return NextResponse.json({ error: "Nama produk, penjual, WA, dan harga wajib." }, { status: 400 });
      const produk = await prisma.produkUmkm.create({
        data: {
          namaProduk: String(b.namaProduk).slice(0, 160), kategori: String(b.kategori || "Lainnya").slice(0, 60),
          harga: Math.round(Number(b.harga)), satuan: String(b.satuan || "pcs").slice(0, 30),
          stok: b.stok === "" || b.stok == null || !Number.isFinite(Number(b.stok)) ? null : Math.max(0, Math.round(Number(b.stok))),
          deskripsi: String(b.deskripsi || ""), gambarUrl: gambarValid(b.gambarUrl),
          namaPenjual: String(b.namaPenjual).slice(0, 120),
          dusun: String(b.dusun || admin.wilayahDusun || "Dusun 1"), rw: String(b.rw || admin.wilayahRw || "001"), rt: String(b.rt || admin.wilayahRt || "001"),
          noWa: String(b.noWa).replace(/[^\d+]/g, "").slice(0, 20), status: "DISETUJUI",
        },
      });
      await catatLog(admin.nama, "Tambah produk marketplace", "konten", produk.namaProduk, admin.userId);
      return NextResponse.json({ ok: true, produk });
    }
    return NextResponse.json({ error: "Tipe konten tidak dikenal." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Gagal menyimpan konten." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!bolehKelola(admin.role)) return NextResponse.json({ error: "Kelola konten hanya Super Admin/Kades/Kadus." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const tipe = String(b.tipe ?? "");
  try {
    if (tipe === "profil") {
      if (!b.visi || !b.misi) return NextResponse.json({ error: "Visi dan misi wajib." }, { status: 400 });
      const data = {
        visi: String(b.visi), misi: String(b.misi),
        sambutanKades: b.sambutanKades ? String(b.sambutanKades) : null,
        namaKades: b.namaKades ? String(b.namaKades).slice(0, 120) : null,
        sejarah: b.sejarah ? String(b.sejarah) : null,
        alamatKantor: b.alamatKantor ? String(b.alamatKantor).slice(0, 255) : null,
        telepon: b.telepon ? String(b.telepon).slice(0, 30) : null,
        email: b.email ? String(b.email).slice(0, 120) : null,
        jamLayanan: b.jamLayanan ? String(b.jamLayanan).slice(0, 120) : null,
      };
      const profil = await prisma.profilDesa.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
      await catatLog(admin.nama, "Ubah profil/visi misi desa", "konten", "", admin.userId);
      return NextResponse.json({ ok: true, profil });
    }
    if (tipe === "produk-status") {
      if (!["DISETUJUI", "DITOLAK", "PENDING"].includes(String(b.status)))
        return NextResponse.json({ error: "Status produk tidak valid." }, { status: 400 });
      const produk = await prisma.produkUmkm.update({
        where: { id: Number(b.id) },
        data: { status: b.status, catatanAdmin: b.catatan ? String(b.catatan).slice(0, 255) : null },
      });
      await catatLog(admin.nama, `Produk -> ${b.status}`, "konten", produk.namaProduk, admin.userId);
      return NextResponse.json({ ok: true, produk });
    }
    if (tipe === "berita-publik" || tipe === "galeri-publik") {
      const data = { isPublik: Boolean(b.isPublik) };
      const hasil = tipe === "berita-publik"
        ? await prisma.beritaDesa.update({ where: { id: Number(b.id) }, data })
        : await prisma.galeriDesa.update({ where: { id: Number(b.id) }, data });
      return NextResponse.json({ ok: true, hasil });
    }
    return NextResponse.json({ error: "Tipe tidak dikenal." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui konten." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!bolehKelola(admin.role)) return NextResponse.json({ error: "Kelola konten hanya Super Admin/Kades/Kadus." }, { status: 403 });
  const { searchParams } = new URL(req.url);
  const tipe = searchParams.get("tipe");
  const id = Number(searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "ID wajib." }, { status: 400 });
  try {
    if (tipe === "berita") await prisma.beritaDesa.delete({ where: { id } });
    else if (tipe === "galeri") await prisma.galeriDesa.delete({ where: { id } });
    else if (tipe === "produk") await prisma.produkUmkm.delete({ where: { id } });
    else return NextResponse.json({ error: "Tipe tidak dikenal." }, { status: 400 });
    await catatLog(admin.nama, `Hapus ${tipe}`, "konten", `#${id}`, admin.userId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Gagal menghapus." }, { status: 500 });
  }
}
