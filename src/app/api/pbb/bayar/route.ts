import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { dalamWilayah, catatLog } from "@/lib/rbac";

// Catat pelunasan per NOP per tahun oleh RT/RW/Kadus/Admin wilayahnya.
export async function POST(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (admin.role === "KADES") return NextResponse.json({ error: "Kades akses baca/monitoring; pencatatan oleh operator/RT/RW/Kadus." }, { status: 403 });
  const { nop, tahun } = await req.json().catch(() => ({}));
  const tagihan = await prisma.pbbTagihan.findUnique({ where: { nop_tahun: { nop: String(nop ?? ""), tahun: Number(tahun) } }, include: { sppt: true } });
  if (!tagihan) return NextResponse.json({ error: "Tagihan tidak ditemukan." }, { status: 404 });
  if (!dalamWilayah(admin, tagihan.sppt)) return NextResponse.json({ error: "Di luar wilayah akses Anda." }, { status: 403 });
  if (tagihan.statusBayar === "LUNAS") return NextResponse.json({ error: "Tagihan tahun ini sudah lunas." }, { status: 409 });
  const updated = await prisma.pbbTagihan.update({
    where: { id: tagihan.id },
    data: { statusBayar: "LUNAS", tanggalBayar: new Date(), kolektorId: admin.userId },
  });
  await catatLog(admin.nama, "Catat pelunasan PBB", "pbb", `${nop} tahun ${tahun}`, admin.userId);
  return NextResponse.json({ ok: true, tagihan: updated });
}
