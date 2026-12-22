import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ambilSesi, wajibWarga } from "@/lib/auth";
import { ambilTarifOjek, buatKodeTiket, hpValid, normalisasiHp } from "@/lib/kode";
import { batasi, responsTerlaluBanyak } from "@/lib/rate-limit";

// v10b Ojek & Antar Desa.
// GET: tarif zona + driver AKTIF yang sedang online (tanpa NIK), plus
// order saya (warga login) dan order tersedia (bila login sebagai driver).
// POST: warga order (antar orang/barang/titip belanja), bayar langsung
// ke driver. PATCH: batal oleh pemesan, ambil/antar/selesai oleh driver.
// Order diambil secara atomik (updateMany status MENCARI_DRIVER) supaya
// tidak bisa diambil dua driver sekaligus.
const JENIS = ["ANTAR_ORANG", "ANTAR_BARANG", "TITIP_BELANJA"];

function tampilDriver(d: {
  id: number; nama: string; noWa: string; motor: string; platNomor: string;
  dusun: string; rw: string; rt: string; fotoUrl: string | null; online: boolean; status: string;
}) {
  return {
    id: d.id, nama: d.nama, noWa: d.noWa, motor: d.motor, platNomor: d.platNomor,
    dusun: d.dusun, rw: d.rw, rt: d.rt, fotoUrl: d.fotoUrl, online: d.online, status: d.status,
  };
}

export async function GET() {
  const sesi = await ambilSesi();
  const [tarif, driverOnline] = await Promise.all([
    ambilTarifOjek(),
    prisma.driverOjek.findMany({
      where: { status: "AKTIF", online: true },
      orderBy: { nama: "asc" },
      take: 50,
    }),
  ]);
  let orderSaya: unknown[] = [];
  let driverSaya: unknown = null;
  let orderTersedia: unknown[] = [];
  let orderDriver: unknown[] = [];
  if (sesi?.tipe === "warga") {
    orderSaya = await prisma.orderOjek.findMany({
      where: { nikPemesan: sesi.nik },
      include: { driver: true },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
    orderSaya = (orderSaya as { driver: unknown }[]).map((o) => ({
      ...o,
      driver: o.driver ? tampilDriver(o.driver as never) : null,
    }));
    const d = await prisma.driverOjek.findUnique({ where: { nik: sesi.nik } });
    if (d) {
      driverSaya = { ...tampilDriver(d), catatanAdmin: d.catatanAdmin };
      if (d.status === "AKTIF" && d.online) {
        orderTersedia = await prisma.orderOjek.findMany({
          where: { status: "MENCARI_DRIVER", nikPemesan: { not: sesi.nik } },
          orderBy: { createdAt: "asc" },
          take: 30,
        });
      }
      orderDriver = await prisma.orderOjek.findMany({
        where: { driverId: d.id },
        orderBy: { createdAt: "desc" },
        take: 20,
      });
    }
  }
  return NextResponse.json({
    tarif,
    driverOnline: driverOnline.map(tampilDriver),
    orderSaya,
    driverSaya,
    orderTersedia,
    orderDriver,
    loginWarga: sesi?.tipe === "warga",
  });
}

export async function POST(req: Request) {
  const warga = await wajibWarga();
  if (!warga) return NextResponse.json({ error: "Login Portal Warga dulu untuk memesan ojek." }, { status: 401 });
  const batas = batasi(req, "order-ojek", warga.nik, { maksPerIp: 30, maksPerIdentifier: 10, jendelaMenit: 60 });
  if (!batas.boleh) return responsTerlaluBanyak(batas.tungguDetik);
  const b = await req.json().catch(() => ({}));
  if (!JENIS.includes(String(b.jenis)))
    return NextResponse.json({ error: "Pilih jenis order: antar orang, antar barang, atau titip belanja." }, { status: 400 });
  const titikJemput = String(b.titikJemput ?? "").trim().slice(0, 255);
  const tujuan = String(b.tujuan ?? "").trim().slice(0, 255);
  if (titikJemput.length < 3 || tujuan.length < 3)
    return NextResponse.json({ error: "Titik jemput dan tujuan wajib diisi jelas." }, { status: 400 });
  if (!hpValid(b.noWaPemesan))
    return NextResponse.json({ error: "Nomor WA pemesan harus valid (08…) supaya driver bisa menghubungi." }, { status: 400 });
  const tarif = await ambilTarifOjek();
  const zona = tarif.find((t) => t.zona === String(b.zona));
  if (!zona) return NextResponse.json({ error: "Pilih zona tarif yang tersedia." }, { status: 400 });
  const berjalan = await prisma.orderOjek.count({
    where: { nikPemesan: warga.nik, status: { in: ["MENCARI_DRIVER", "DIAMBIL", "DIANTAR"] } },
  });
  if (berjalan >= 3)
    return NextResponse.json({ error: "Anda masih punya 3 order berjalan. Selesaikan/batalkan dulu sebelum order lagi." }, { status: 409 });

  for (let coba = 0; coba < 5; coba++) {
    try {
      const order = await prisma.orderOjek.create({
        data: {
          kodeTiket: buatKodeTiket("OJK"),
          nikPemesan: warga.nik,
          namaPemesan: warga.nama,
          noWaPemesan: normalisasiHp(b.noWaPemesan),
          jenis: b.jenis as never,
          titikJemput,
          tujuan,
          zona: zona.zona,
          tarif: zona.nominal,
          catatan: b.catatan ? String(b.catatan).slice(0, 1000) : null,
          status: "MENCARI_DRIVER",
        },
      });
      return NextResponse.json({ ok: true, order });
    } catch (e) {
      if (coba === 4) throw e;
    }
  }
  return NextResponse.json({ error: "Gagal membuat order, coba lagi." }, { status: 500 });
}

export async function PATCH(req: Request) {
  const warga = await wajibWarga();
  if (!warga) return NextResponse.json({ error: "Login Portal Warga dulu." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const aksi = String(b.aksi ?? "");
  const order = await prisma.orderOjek.findUnique({ where: { id: Number(b.id) } });
  if (!order) return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });

  if (aksi === "BATAL_PEMESAN") {
    if (order.nikPemesan !== warga.nik)
      return NextResponse.json({ error: "Ini bukan order Anda." }, { status: 403 });
    if (order.status !== "MENCARI_DRIVER")
      return NextResponse.json({ error: "Order sudah diambil driver, hubungi driver lewat WA untuk membatalkan." }, { status: 409 });
    const updated = await prisma.orderOjek.update({ where: { id: order.id }, data: { status: "BATAL" } });
    return NextResponse.json({ ok: true, order: updated });
  }

  // Aksi driver: identitas driver = akun warga dengan NIK yang sama.
  const driver = await prisma.driverOjek.findUnique({ where: { nik: warga.nik } });
  if (!driver || driver.status !== "AKTIF")
    return NextResponse.json({ error: "Anda belum terdaftar sebagai driver aktif." }, { status: 403 });

  if (aksi === "AMBIL") {
    if (!driver.online)
      return NextResponse.json({ error: "Anda sedang offline. Nyalakan status online dulu untuk mengambil order." }, { status: 409 });
    if (order.nikPemesan === warga.nik)
      return NextResponse.json({ error: "Tidak bisa mengambil order sendiri." }, { status: 400 });
    const sibuk = await prisma.orderOjek.count({
      where: { driverId: driver.id, status: { in: ["DIAMBIL", "DIANTAR"] } },
    });
    if (sibuk > 0)
      return NextResponse.json({ error: "Selesaikan order yang sedang Anda antar dulu." }, { status: 409 });
    // Atomik: hanya berhasil bila status masih MENCARI_DRIVER.
    const hasil = await prisma.orderOjek.updateMany({
      where: { id: order.id, status: "MENCARI_DRIVER" },
      data: { status: "DIAMBIL", driverId: driver.id, diambilPada: new Date() },
    });
    if (hasil.count === 0)
      return NextResponse.json({ error: "Order sudah diambil driver lain atau dibatalkan." }, { status: 409 });
    const updated = await prisma.orderOjek.findUnique({ where: { id: order.id } });
    return NextResponse.json({ ok: true, order: updated });
  }

  if (order.driverId !== driver.id)
    return NextResponse.json({ error: "Order ini bukan order yang Anda ambil." }, { status: 403 });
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
    return NextResponse.json({ ok: true, order: updated });
  }
  if (aksi === "BATAL_DRIVER") {
    if (!["DIAMBIL", "DIANTAR"].includes(order.status))
      return NextResponse.json({ error: `Order berstatus ${order.status}.` }, { status: 409 });
    // Lepas kembali ke antrean supaya driver lain bisa mengambil.
    const updated = await prisma.orderOjek.update({
      where: { id: order.id },
      data: { status: "MENCARI_DRIVER", driverId: null, diambilPada: null },
    });
    return NextResponse.json({ ok: true, order: updated });
  }
  return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
}
