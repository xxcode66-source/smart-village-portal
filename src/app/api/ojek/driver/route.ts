import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibWarga } from "@/lib/auth";
import { hpValid, normalisasiHp } from "@/lib/kode";
import { prosesDispatch } from "@/lib/dispatch";

// v10b: warga terdaftar mendaftar jadi driver (admin acc dulu), lalu
// driver aktif bisa online/offline sendiri.
export async function POST(req: Request) {
  const warga = await wajibWarga();
  if (!warga) return NextResponse.json({ error: "Login Portal Warga dulu untuk daftar jadi driver." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const motor = String(b.motor ?? "").trim().slice(0, 80);
  const platNomor = String(b.platNomor ?? "").trim().toUpperCase().slice(0, 20);
  if (!motor || !platNomor)
    return NextResponse.json({ error: "Jenis motor dan plat nomor wajib diisi." }, { status: 400 });
  if (!hpValid(b.noWa))
    return NextResponse.json({ error: "Nomor WA driver harus valid (08…)." }, { status: 400 });
  const penduduk = await prisma.penduduk.findUnique({ where: { nik: warga.nik } });
  if (!penduduk) return NextResponse.json({ error: "Data penduduk tidak ditemukan." }, { status: 404 });
  const fotoUrl =
    typeof b.fotoUrl === "string" && b.fotoUrl.startsWith("data:image/") && b.fotoUrl.length <= 900_000
      ? b.fotoUrl
      : null;

  const ada = await prisma.driverOjek.findUnique({ where: { nik: warga.nik } });
  if (ada && ["MENUNGGU", "AKTIF"].includes(ada.status)) {
    return NextResponse.json(
      { error: ada.status === "AKTIF" ? "Anda sudah terdaftar sebagai driver aktif." : "Pendaftaran driver Anda sedang menunggu acc admin desa." },
      { status: 409 },
    );
  }
  const data = {
    nama: penduduk.namaLengkap,
    noWa: normalisasiHp(b.noWa),
    motor,
    platNomor,
    dusun: penduduk.dusun,
    rw: penduduk.rw,
    rt: penduduk.rt,
    fotoUrl,
    status: "MENUNGGU" as never,
    online: false,
    catatanAdmin: null,
    diputuskanOleh: null,
    diputuskanPada: null,
  };
  const driver = ada
    ? await prisma.driverOjek.update({ where: { nik: warga.nik }, data })
    : await prisma.driverOjek.create({ data: { nik: warga.nik, ...data } });
  return NextResponse.json({
    ok: true,
    driver: { id: driver.id, nama: driver.nama, status: driver.status },
    pesan: "Pendaftaran driver terkirim. Admin desa akan memeriksa dan meng-acc — Anda bisa online setelah di-acc.",
  });
}

export async function PATCH(req: Request) {
  const warga = await wajibWarga();
  if (!warga) return NextResponse.json({ error: "Login Portal Warga dulu." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const driver = await prisma.driverOjek.findUnique({ where: { nik: warga.nik } });
  if (!driver) return NextResponse.json({ error: "Anda belum terdaftar sebagai driver." }, { status: 404 });
  if (driver.status !== "AKTIF")
    return NextResponse.json(
      { error: driver.status === "MENUNGGU" ? "Pendaftaran driver masih menunggu acc admin." : `Status driver Anda ${driver.status}, tidak bisa online.` },
      { status: 409 },
    );
  const online = Boolean(b.online);
  const updated = await prisma.driverOjek.update({ where: { id: driver.id }, data: { online } });
  await prosesDispatch();
  return NextResponse.json({ ok: true, online: updated.online });
}
