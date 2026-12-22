import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ambilSesi } from "@/lib/auth";
import { catatLog, filterWilayah, dalamWilayah } from "@/lib/rbac";
import { buatKodeTiket, lengkapiKodeLaporan } from "@/lib/kode";

// Laporan/pengaduan warga. Warga: buat + lihat miliknya. Perangkat: lihat semua + tanggapi.
export async function GET() {
  const sesi = await ambilSesi();
  await lengkapiKodeLaporan().catch(() => {});
  if (!sesi) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  // Perangkat wilayah (RT/RW/Kadus): hanya laporan masyarakat wilayahnya.
  let where: { nikPelapor?: string | { in: string[] } } = {};
  if (sesi.tipe === "warga") where = { nikPelapor: sesi.nik };
  else {
    const wilayah = filterWilayah(sesi);
    if (Object.keys(wilayah).length) {
      const nik = (await prisma.penduduk.findMany({ where: wilayah, select: { nik: true } })).map((p) => p.nik);
      where = { nikPelapor: { in: nik } };
    }
  }
  const laporan = await prisma.laporanWarga.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return NextResponse.json({
    laporan,
    role: sesi.tipe === "admin" ? sesi.role : "WARGA",
    wilayah: sesi.tipe === "admin"
      ? { dusun: sesi.wilayahDusun, rw: sesi.wilayahRw, rt: sesi.wilayahRt }
      : null,
  });
}

export async function POST(req: Request) {
  const sesi = await ambilSesi();
  if (!sesi || sesi.tipe !== "warga") return NextResponse.json({ error: "Login warga dulu." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (!b.judul || !b.isi) return NextResponse.json({ error: "Judul dan isi laporan wajib." }, { status: 400 });
  // Foto kejadian OPSIONAL (v8): boleh kosong, kalau ada harus gambar terkompres.
  const foto = b.fotoGambar ? String(b.fotoGambar) : null;
  if (foto && (!foto.startsWith("data:image/") || foto.length > 900_000))
    return NextResponse.json({ error: "Foto laporan harus gambar dan tidak terlalu besar (maks ±650 KB setelah kompres)." }, { status: 400 });
  const laporan = await prisma.laporanWarga.create({
    data: {
      nikPelapor: sesi.nik, namaPelapor: sesi.nama,
      kategori: String(b.kategori || "Umum").slice(0, 60),
      judul: String(b.judul).slice(0, 200), isi: String(b.isi).slice(0, 3000),
      lokasi: b.lokasi ? String(b.lokasi).slice(0, 200) : null, fotoGambar: foto, status: "BARU",
      kodeTiket: buatKodeTiket("LPR"),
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
  const ada = await prisma.laporanWarga.findUnique({ where: { id: Number(b.id) } });
  if (!ada) return NextResponse.json({ error: "Laporan tidak ditemukan." }, { status: 404 });
  const pelapor = await prisma.penduduk.findUnique({ where: { nik: ada.nikPelapor } });
  if (pelapor && !dalamWilayah(sesi, pelapor)) return NextResponse.json({ error: "Laporan di luar wilayah akses Anda." }, { status: 403 });
  if (!pelapor && sesi.role === "RT") return NextResponse.json({ error: "Laporan di luar wilayah akses Anda." }, { status: 403 });
  if (["SELESAI", "DITOLAK"].includes(ada.status))
    return NextResponse.json({ error: `Laporan sudah ${ada.status} (final). Warga bisa membuat laporan baru bila masalahnya muncul lagi.` }, { status: 409 });
  if (b.status === "DITOLAK" && !String(b.tanggapan ?? "").trim())
    return NextResponse.json({ error: "Menolak laporan wajib pakai tanggapan/alasan untuk warga." }, { status: 400 });
  const laporan = await prisma.laporanWarga.update({
    where: { id: Number(b.id) },
    data: { status: b.status, tanggapan: b.tanggapan ? String(b.tanggapan).slice(0, 2000) : undefined },
  });
  await catatLog(sesi.nama, `Laporan -> ${b.status}`, "laporan", laporan.judul, sesi.userId);
  return NextResponse.json({ ok: true, laporan });
}
