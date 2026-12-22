import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { wajibWarga } from "@/lib/auth";
import { ambilTarifOjek, buatKodeTiket, hpValid, normalisasiHp } from "@/lib/kode";
import { prosesDispatch, koordinatValid } from "@/lib/dispatch";
import { batasi, responsTerlaluBanyak } from "@/lib/rate-limit";

// v13 marketplace delivery: pembeli checkout produk + pilih
// "Diantar driver desa" -> order driver terhubung dibuat (titik ambil
// toko, titik antar pembeli, ongkir tarif zona, bayar tunai ke driver
// + harga barang ke toko). Dispatch dimulai saat toko menekan
// "Siap Diambil" supaya driver tidak menunggu makanan dibuat.
// Klik checkout dobel tidak dobel: kunciIdempoten unik dari klien.

export async function GET() {
  const warga = await wajibWarga();
  if (!warga) return NextResponse.json({ loginWarga: false, pesananSaya: [], pesananMasuk: [] });
  await prosesDispatch();
  const [pesananSaya, pesananMasuk] = await Promise.all([
    prisma.orderOjek.findMany({
      where: { nikPemesan: warga.nik, sumber: "MARKETPLACE" },
      include: { driver: { select: { nama: true, motor: true, platNomor: true, noWa: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.orderOjek.findMany({
      where: { nikPenjual: warga.nik, sumber: "MARKETPLACE" },
      include: { driver: { select: { nama: true, motor: true, platNomor: true, noWa: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);
  return NextResponse.json({ loginWarga: true, pesananSaya, pesananMasuk });
}

export async function POST(req: Request) {
  const warga = await wajibWarga();
  if (!warga)
    return NextResponse.json({ error: "Login Portal Warga dulu untuk pesan dengan delivery." }, { status: 401 });
  const batas = batasi(req, "order-marketplace", warga.nik, { maksPerIp: 30, maksPerIdentifier: 10, jendelaMenit: 60 });
  if (!batas.boleh) return responsTerlaluBanyak(batas.tungguDetik);
  const b = await req.json().catch(() => ({}));

  const kunci = String(b.kunciIdempoten ?? "").slice(0, 80) || null;
  if (kunci) {
    const sudahAda = await prisma.orderOjek.findUnique({ where: { kunciIdempoten: kunci } });
    if (sudahAda) {
      if (sudahAda.nikPemesan !== warga.nik)
        return NextResponse.json({ error: "Kunci pesanan tidak valid." }, { status: 409 });
      return NextResponse.json({ ok: true, order: sudahAda, dobel: true });
    }
  }

  const produk = await prisma.produkUmkm.findUnique({ where: { id: Number(b.produkId) } });
  if (!produk || produk.status !== "DISETUJUI")
    return NextResponse.json({ error: "Produk tidak ditemukan / belum disetujui admin." }, { status: 404 });
  if (produk.nikPenjual === warga.nik)
    return NextResponse.json({ error: "Ini produk Anda sendiri — tidak perlu delivery ke diri sendiri." }, { status: 400 });
  const qty = Math.max(1, Math.min(99, Math.round(Number(b.qty) || 1)));
  if (produk.stok != null && qty > produk.stok)
    return NextResponse.json({ error: `Stok tinggal ${produk.stok} ${produk.satuan}.` }, { status: 409 });
  const alamatAntar = String(b.alamatAntar ?? "").trim().slice(0, 255);
  if (alamatAntar.length < 5)
    return NextResponse.json({ error: "Alamat antar wajib diisi jelas (dusun/RT/RW + patokan)." }, { status: 400 });
  if (!hpValid(b.noWaPemesan))
    return NextResponse.json({ error: "Nomor WA pembeli harus valid (08…)." }, { status: 400 });
  const tarif = await ambilTarifOjek();
  const zona = tarif.find((t) => t.zona === String(b.zona));
  if (!zona) return NextResponse.json({ error: "Pilih zona ongkir yang tersedia." }, { status: 400 });
  const pembeli = await prisma.penduduk.findUnique({ where: { nik: warga.nik } });
  const pinAntar = koordinatValid(b.latAntar, b.lngAntar);
  const berjalan = await prisma.orderOjek.count({
    where: { nikPemesan: warga.nik, status: { in: ["MENUNGGU_TOKO", "MENCARI_DRIVER", "DIAMBIL", "DIANTAR"] } },
  });
  if (berjalan >= 3)
    return NextResponse.json({ error: "Anda masih punya 3 order berjalan. Selesaikan/batalkan dulu." }, { status: 409 });

  for (let coba = 0; coba < 5; coba++) {
    try {
      const order = await prisma.orderOjek.create({
        data: {
          kodeTiket: buatKodeTiket("OJK"),
          nikPemesan: warga.nik,
          namaPemesan: warga.nama,
          noWaPemesan: normalisasiHp(b.noWaPemesan),
          jenis: "DELIVERY_MARKETPLACE" as never,
          sumber: "MARKETPLACE",
          produkId: produk.id,
          nikPenjual: produk.nikPenjual,
          namaToko: produk.namaPenjual,
          ringkasanItem: `${qty}× ${produk.namaProduk}`,
          titikJemput: `${produk.namaPenjual} — ${produk.dusun} RT ${produk.rt}/RW ${produk.rw}`,
          tujuan: alamatAntar,
          areaAntar: pembeli ? `${pembeli.dusun} RT ${pembeli.rt}/RW ${pembeli.rw}` : null,
          latAmbil: produk.latToko,
          lngAmbil: produk.lngToko,
          latAntar: pinAntar?.lat ?? null,
          lngAntar: pinAntar?.lng ?? null,
          zona: zona.zona,
          tarif: zona.nominal,
          catatan: [
            `Harga barang ${qty}× Rp${produk.harga.toLocaleString("id-ID")} dibayar ke toko/driver saat antar.`,
            b.catatan ? String(b.catatan).slice(0, 500) : "",
          ].filter(Boolean).join(" "),
          kodeAmbil: String(randomInt(1000, 10000)),
          kunciIdempoten: kunci,
          status: "MENUNGGU_TOKO" as never,
        },
      });
      return NextResponse.json({
        ok: true,
        order,
        pesan: "Pesanan masuk ke toko. Begitu toko menekan Siap Diambil, sistem otomatis menawarkan ke driver online secara bergilir — Anda tidak perlu mencari driver sendiri.",
      });
    } catch (e) {
      // Bentrok kunci idempoten = checkout dobel; kembalikan yang pertama.
      if (kunci) {
        const sudahAda = await prisma.orderOjek.findUnique({ where: { kunciIdempoten: kunci } });
        if (sudahAda && sudahAda.nikPemesan === warga.nik)
          return NextResponse.json({ ok: true, order: sudahAda, dobel: true });
      }
      if (coba === 4) throw e;
    }
  }
  return NextResponse.json({ error: "Gagal membuat pesanan, coba lagi." }, { status: 500 });
}

export async function PATCH(req: Request) {
  const warga = await wajibWarga();
  if (!warga) return NextResponse.json({ error: "Login Portal Warga dulu." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const aksi = String(b.aksi ?? "");
  const order = await prisma.orderOjek.findUnique({ where: { id: Number(b.id) } });
  if (!order || order.sumber !== "MARKETPLACE")
    return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });

  if (aksi === "SIAP") {
    if (order.nikPenjual !== warga.nik)
      return NextResponse.json({ error: "Ini bukan pesanan toko Anda." }, { status: 403 });
    const hasil = await prisma.orderOjek.updateMany({
      where: { id: order.id, status: "MENUNGGU_TOKO" as never },
      data: { status: "MENCARI_DRIVER" },
    });
    if (hasil.count === 0)
      return NextResponse.json({ error: `Pesanan berstatus ${order.status}, tidak bisa ditandai siap.` }, { status: 409 });
    await prosesDispatch(); // langsung ditawarkan ke driver online bergilir
    const updated = await prisma.orderOjek.findUnique({ where: { id: order.id } });
    return NextResponse.json({ ok: true, order: updated });
  }
  if (aksi === "BATAL_TOKO") {
    if (order.nikPenjual !== warga.nik)
      return NextResponse.json({ error: "Ini bukan pesanan toko Anda." }, { status: 403 });
    if (!["MENUNGGU_TOKO", "MENCARI_DRIVER"].includes(order.status))
      return NextResponse.json({ error: "Driver sudah mengambil pesanan — hubungi driver/pembeli lewat WA." }, { status: 409 });
    const updated = await prisma.orderOjek.update({
      where: { id: order.id },
      data: { status: "BATAL", tawaranDriverId: null, tawaranSampai: null },
    });
    return NextResponse.json({ ok: true, order: updated });
  }
  if (aksi === "BATAL_PEMBELI") {
    if (order.nikPemesan !== warga.nik)
      return NextResponse.json({ error: "Ini bukan pesanan Anda." }, { status: 403 });
    if (!["MENUNGGU_TOKO", "MENCARI_DRIVER"].includes(order.status))
      return NextResponse.json({ error: "Driver sudah mengambil pesanan — hubungi driver lewat WA." }, { status: 409 });
    const updated = await prisma.orderOjek.update({
      where: { id: order.id },
      data: { status: "BATAL", tawaranDriverId: null, tawaranSampai: null },
    });
    return NextResponse.json({ ok: true, order: updated });
  }
  return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
}
