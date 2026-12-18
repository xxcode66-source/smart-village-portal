import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sensorNik } from "@/lib/format";
import { batasi, responsTerlaluBanyak } from "@/lib/rate-limit";

// Cek publik TERBATAS: hanya konfirmasi terdaftar + NIK tersensor + dusun.
// Sengaja tidak menampilkan bansos/PBB/surat — itu hanya di portal warga.
export async function POST(req: Request) {
  const { nik } = await req.json().catch(() => ({}));
  if (!/^\d{16}$/.test(String(nik ?? ""))) return NextResponse.json({ error: "NIK harus 16 digit angka." }, { status: 400 });
  const batas = batasi(req, "cek-publik", String(nik), { maksPerIp: 30, maksPerIdentifier: 10, jendelaMenit: 10 });
  if (!batas.boleh) return responsTerlaluBanyak(batas.tungguDetik);
  const p = await prisma.penduduk.findUnique({ where: { nik: String(nik) }, select: { nik: true, namaLengkap: true, dusun: true, statusPenduduk: true } });
  if (!p) return NextResponse.json({ terdaftar: false });
  const namaSebagian = p.namaLengkap.split(" ").map((k) => (k.length > 2 ? k.slice(0, 2) + "***" : k)).join(" ");
  return NextResponse.json({ terdaftar: true, nikTersensor: sensorNik(p.nik), namaSebagian, dusun: p.dusun, statusPenduduk: p.statusPenduduk });
}
