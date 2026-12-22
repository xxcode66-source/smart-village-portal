import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibWarga } from "@/lib/auth";
import { hpValid, normalisasiHp } from "@/lib/kode";
import {
  prosesDispatch, tampilTawaran, parseDitolak, koordinatValid, DURASI_TAWARAN_DETIK,
} from "@/lib/dispatch";

// v12 modul driver mandiri: satu backend/database/login yang sama,
// tapi endpoint + izin khusus driver. Driver hanya boleh melihat
// tawaran untuknya, order aktif miliknya, dan riwayat/penghasilannya
// sendiri. Bukan driver / menunggu acc / ditolak -> ditolak server.

async function driverDariSesi() {
  const warga = await wajibWarga();
  if (!warga) return { warga: null, driver: null };
  const driver = await prisma.driverOjek.findUnique({ where: { nik: warga.nik } });
  return { warga, driver };
}

function batasJakarta() {
  const sekarang = new Date();
  const jakarta = new Date(sekarang.getTime() + 7 * 3600_000);
  const awalHari = new Date(jakarta);
  awalHari.setUTCHours(0, 0, 0, 0);
  const awalBulan = new Date(jakarta);
  awalBulan.setUTCDate(1);
  awalBulan.setUTCHours(0, 0, 0, 0);
  return {
    hari: new Date(awalHari.getTime() - 7 * 3600_000),
    bulan: new Date(awalBulan.getTime() - 7 * 3600_000),
  };
}

export async function GET() {
  const { warga, driver } = await driverDariSesi();
  if (!warga) return NextResponse.json({ loginWarga: false, driver: null });
  if (!driver) return NextResponse.json({ loginWarga: true, driver: null });
  const profil = {
    id: driver.id, nama: driver.nama, noWa: driver.noWa, motor: driver.motor,
    platNomor: driver.platNomor, dusun: driver.dusun, rw: driver.rw, rt: driver.rt,
    fotoUrl: driver.fotoUrl, status: driver.status, online: driver.online,
    catatanAdmin: driver.catatanAdmin,
  };
  if (driver.status !== "AKTIF") {
    return NextResponse.json({ loginWarga: true, driver: profil, tawaran: null, orderAktif: null, riwayat: [], penghasilan: null });
  }

  await prosesDispatch();
  const [tawaranMentah, orderAktif, riwayat] = await Promise.all([
    driver.online
      ? prisma.orderOjek.findFirst({
          where: {
            status: "MENCARI_DRIVER",
            tawaranDriverId: driver.id,
            tawaranSampai: { gt: new Date() },
          },
          orderBy: { createdAt: "asc" },
        })
      : Promise.resolve(null),
    prisma.orderOjek.findFirst({
      where: { driverId: driver.id, status: { in: ["DIAMBIL", "DIANTAR"] } },
      orderBy: { diambilPada: "desc" },
    }),
    prisma.orderOjek.findMany({
      where: { driverId: driver.id, status: { in: ["SELESAI", "BATAL"] } },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  const { hari, bulan } = batasJakarta();
  const [aggHari, aggBulan, aggTotal] = await Promise.all([
    prisma.orderOjek.aggregate({
      where: { driverId: driver.id, status: "SELESAI", selesaiPada: { gte: hari } },
      _sum: { tarif: true }, _count: true,
    }),
    prisma.orderOjek.aggregate({
      where: { driverId: driver.id, status: "SELESAI", selesaiPada: { gte: bulan } },
      _sum: { tarif: true }, _count: true,
    }),
    prisma.orderOjek.aggregate({
      where: { driverId: driver.id, status: "SELESAI" },
      _sum: { tarif: true }, _count: true,
    }),
  ]);

  return NextResponse.json({
    loginWarga: true,
    driver: profil,
    durasiTawaranDetik: DURASI_TAWARAN_DETIK,
    tawaran: tawaranMentah ? tampilTawaran(tawaranMentah, driver.lat, driver.lng) : null,
    orderAktif,
    riwayat,
    penghasilan: {
      hariIni: aggHari._sum.tarif ?? 0, orderHariIni: aggHari._count,
      bulanIni: aggBulan._sum.tarif ?? 0, orderBulanIni: aggBulan._count,
      total: aggTotal._sum.tarif ?? 0, orderTotal: aggTotal._count,
    },
  });
}

export async function PATCH(req: Request) {
  const { warga, driver } = await driverDariSesi();
  if (!warga) return NextResponse.json({ error: "Login Portal Warga dulu." }, { status: 401 });
  if (!driver) return NextResponse.json({ error: "Anda belum terdaftar sebagai driver." }, { status: 403 });
  if (driver.status !== "AKTIF")
    return NextResponse.json(
      { error: driver.status === "MENUNGGU" ? "Pendaftaran driver masih menunggu acc admin desa." : `Status driver Anda ${driver.status}.` },
      { status: 403 },
    );
  const b = await req.json().catch(() => ({}));
  const aksi = String(b.aksi ?? "");

  if (aksi === "ONLINE" || aksi === "OFFLINE" || aksi === "LOKASI") {
    const koord = koordinatValid(b.lat, b.lng);
    const data: Record<string, unknown> = {};
    if (aksi !== "LOKASI") data.online = aksi === "ONLINE";
    if (koord) {
      data.lat = koord.lat;
      data.lng = koord.lng;
      data.lokasiPada = new Date();
    }
    const updated = await prisma.driverOjek.update({ where: { id: driver.id }, data });
    // Driver baru online -> order antre langsung ditawarkan secara adil.
    await prosesDispatch();
    return NextResponse.json({ ok: true, online: updated.online });
  }

  if (aksi === "PROFIL") {
    const motor = String(b.motor ?? "").trim().slice(0, 80);
    const platNomor = String(b.platNomor ?? "").trim().toUpperCase().slice(0, 20);
    if (!motor || !platNomor)
      return NextResponse.json({ error: "Motor dan plat nomor wajib diisi." }, { status: 400 });
    if (!hpValid(b.noWa))
      return NextResponse.json({ error: "Nomor WA driver harus valid (08…)." }, { status: 400 });
    await prisma.driverOjek.update({
      where: { id: driver.id },
      data: { motor, platNomor, noWa: normalisasiHp(b.noWa) },
    });
    return NextResponse.json({ ok: true });
  }

  // Aksi atas order.
  const order = await prisma.orderOjek.findUnique({ where: { id: Number(b.id) } });
  if (!order) return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });

  if (aksi === "TERIMA") {
    if (!driver.online)
      return NextResponse.json({ error: "Anda sedang offline." }, { status: 409 });
    if (order.nikPemesan === warga.nik)
      return NextResponse.json({ error: "Tidak bisa mengambil order sendiri." }, { status: 400 });
    const sibuk = await prisma.orderOjek.count({
      where: { driverId: driver.id, status: { in: ["DIAMBIL", "DIANTAR"] } },
    });
    if (sibuk > 0)
      return NextResponse.json({ error: "Selesaikan order yang sedang Anda antar dulu." }, { status: 409 });
    // Atomik + eksklusif: hanya driver yang sedang ditawari, sebelum
    // tawaran kedaluwarsa, yang bisa menerima. Klik terlambat ditolak.
    const hasil = await prisma.orderOjek.updateMany({
      where: {
        id: order.id,
        status: "MENCARI_DRIVER",
        tawaranDriverId: driver.id,
        tawaranSampai: { gt: new Date() },
      },
      data: {
        status: "DIAMBIL", driverId: driver.id, diambilPada: new Date(),
        tawaranDriverId: null, tawaranSampai: null,
      },
    });
    if (hasil.count === 0) {
      await prosesDispatch();
      return NextResponse.json(
        { error: "Tawaran ini sudah kedaluwarsa atau bukan untuk Anda — order sudah dipindah ke driver berikutnya." },
        { status: 409 },
      );
    }
    const updated = await prisma.orderOjek.findUnique({ where: { id: order.id } });
    return NextResponse.json({ ok: true, order: updated });
  }

  if (aksi === "TOLAK") {
    if (order.tawaranDriverId !== driver.id || order.status !== "MENCARI_DRIVER")
      return NextResponse.json({ error: "Tawaran ini bukan untuk Anda." }, { status: 409 });
    const ditolak = parseDitolak(order.ditolakDriverIds);
    if (!ditolak.includes(driver.id)) ditolak.push(driver.id);
    await prisma.orderOjek.update({
      where: { id: order.id },
      data: { tawaranDriverId: null, tawaranSampai: null, ditolakDriverIds: ditolak.join(",") },
    });
    await prosesDispatch(); // langsung pindah ke driver berikutnya
    return NextResponse.json({ ok: true });
  }

  if (order.driverId !== driver.id)
    return NextResponse.json({ error: "Order ini bukan order Anda." }, { status: 403 });

  if (aksi === "ANTAR") {
    if (order.status !== "DIAMBIL")
      return NextResponse.json({ error: `Order berstatus ${order.status}, tidak bisa mulai diantar.` }, { status: 409 });
    const updated = await prisma.orderOjek.update({ where: { id: order.id }, data: { status: "DIANTAR" } });
    return NextResponse.json({ ok: true, order: updated });
  }
  if (aksi === "SELESAI") {
    if (!["DIAMBIL", "DIANTAR"].includes(order.status))
      return NextResponse.json({ error: `Order berstatus ${order.status}, tidak bisa diselesaikan.` }, { status: 409 });
    const updated = await prisma.orderOjek.update({
      where: { id: order.id },
      data: { status: "SELESAI", selesaiPada: new Date() },
    });
    await prosesDispatch();
    return NextResponse.json({ ok: true, order: updated });
  }
  if (aksi === "BATAL_DRIVER") {
    if (!["DIAMBIL", "DIANTAR"].includes(order.status))
      return NextResponse.json({ error: `Order berstatus ${order.status}.` }, { status: 409 });
    const ditolak = parseDitolak(order.ditolakDriverIds);
    if (!ditolak.includes(driver.id)) ditolak.push(driver.id);
    const updated = await prisma.orderOjek.update({
      where: { id: order.id },
      data: {
        status: "MENCARI_DRIVER", driverId: null, diambilPada: null,
        tawaranDriverId: null, tawaranSampai: null, ditolakDriverIds: ditolak.join(","),
      },
    });
    await prosesDispatch();
    return NextResponse.json({ ok: true, order: updated });
  }
  return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
}
