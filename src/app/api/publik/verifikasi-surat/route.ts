import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { batasi, responsTerlaluBanyak } from "@/lib/rate-limit";

// v10: verifikasi QR surat. Hanya membuktikan surat itu asli terbit dari
// desa: nomor, jenis, tanggal terbit, status. TANPA NIK, nama lengkap,
// maupun isi surat.
export async function GET(req: Request) {
  const kode = new URL(req.url).searchParams.get("kode")?.trim().toUpperCase() ?? "";
  if (!/^[A-Z0-9]{16,40}$/.test(kode)) {
    return NextResponse.json({ valid: false, pesan: "Kode verifikasi tidak valid." }, { status: 400 });
  }
  const batas = batasi(req, "verifikasi-surat", kode, { maksPerIp: 60, maksPerIdentifier: 20, jendelaMenit: 10 });
  if (!batas.boleh) return responsTerlaluBanyak(batas.tungguDetik);

  const s = await prisma.suratKeluar.findUnique({
    where: { kodeVerifikasi: kode },
    select: {
      nomorSurat: true, jenisSurat: true, statusPengajuan: true,
      createdAt: true, updatedAt: true,
      pemohon: { select: { namaLengkap: true, dusun: true } },
    },
  });
  if (!s || s.statusPengajuan !== "SELESAI" || !s.nomorSurat) {
    return NextResponse.json({
      valid: false,
      pesan: "Surat TIDAK terverifikasi. Kode ini tidak cocok dengan surat resmi yang terbit dari desa. Bila Anda menerima surat berkode ini, konfirmasikan langsung ke kantor desa.",
    });
  }
  const namaSebagian = s.pemohon
    ? s.pemohon.namaLengkap.split(" ").map((k) => (k.length > 2 ? k.slice(0, 2) + "***" : k)).join(" ")
    : null;
  return NextResponse.json({
    valid: true,
    nomorSurat: s.nomorSurat,
    jenisSurat: s.jenisSurat,
    atasNamaSebagian: namaSebagian,
    dusun: s.pemohon?.dusun ?? null,
    tanggalTerbit: s.updatedAt,
    pesan: "Surat ini ASLI terbit dari Pemerintah Desa Kasomalang Kulon.",
  });
}
