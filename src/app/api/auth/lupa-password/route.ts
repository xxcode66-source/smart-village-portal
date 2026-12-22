import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { batasi, responsTerlaluBanyak } from "@/lib/rate-limit";
import { normalisasiHp, hpValid } from "@/lib/kode";

// v10 lupa password: permintaan masuk antrean admin. Respons SELALU generik
// (tidak membocorkan apakah NIK terdaftar / no HP cocok). Permintaan hanya
// dibuat bila akun AKTIF dan no HP cocok dengan yang terdaftar.
export async function POST(req: Request) {
  const { nik, noHp } = await req.json().catch(() => ({}));
  if (!/^\d{16}$/.test(String(nik ?? "")) || !hpValid(noHp)) {
    return NextResponse.json({ error: "NIK harus 16 digit dan nomor HP harus valid (08…). " }, { status: 400 });
  }
  const batas = batasi(req, "lupa-password", String(nik), { maksPerIp: 10, maksPerIdentifier: 5, jendelaMenit: 60 });
  if (!batas.boleh) return responsTerlaluBanyak(batas.tungguDetik);

  const akun = await prisma.akunWarga.findUnique({ where: { nik: String(nik) } });
  if (akun && akun.status === "AKTIF" && normalisasiHp(akun.noHp) === normalisasiHp(noHp)) {
    const pending = await prisma.permintaanResetPassword.findFirst({
      where: { nik: akun.nik, status: "MENUNGGU" },
    });
    if (!pending) {
      await prisma.permintaanResetPassword.create({
        data: { nik: akun.nik, noHp: normalisasiHp(noHp) },
      });
    }
  }
  return NextResponse.json({
    ok: true,
    pesan:
      "Permintaan reset password diterima. Bila NIK dan nomor HP cocok dengan akun terdaftar, perangkat desa akan memprosesnya — password baru disampaikan lewat nomor HP/WhatsApp tersebut atau langsung di kantor desa/RT. Bila belum ada kabar, silakan hubungi RT/perangkat desa.",
  });
}
