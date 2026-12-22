import { prisma } from "./prisma";

// ===== v12/v13: dispatch adil anti-rebutan =====
// Order TIDAK lagi ditampilkan ke semua driver untuk direbutkan
// (siapa cepat dia dapat = rawan ribut, kata Bos). Server memilih SATU
// driver online yang bebas dan menawarkannya eksklusif selama 35 detik.
// Ditolak/timeout -> pindah ke driver berikutnya. Urutan adil:
//   1. paling lama tidak dapat order (belum pernah = paling depan)
//   2. order selesai hari ini paling sedikit
//   3. terdekat ke titik ambil (bila driver membagikan lokasi)
// Driver sibuk/offline/menunggu acc/pemesan sendiri selalu dilewati.
// Prosesnya lazy: dipanggil dari API driver/ojek/marketplace, tanpa
// cron/worker terpisah — cukup untuk skala desa.

export const DURASI_TAWARAN_DETIK = 35;

export function parseDitolak(csv: string | null | undefined): number[] {
  if (!csv) return [];
  return csv.split(",").map((x) => Number(x)).filter((n) => Number.isFinite(n) && n > 0);
}

export function jarakKm(
  aLat: number | null, aLng: number | null,
  bLat: number | null, bLng: number | null,
): number | null {
  if (aLat == null || aLng == null || bLat == null || bLng == null) return null;
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10;
}

function awalHariJakarta(sekarang = new Date()): Date {
  // Tengah malam Asia/Jakarta (UTC+7, tanpa DST) dalam waktu UTC.
  const jakarta = new Date(sekarang.getTime() + 7 * 3600_000);
  jakarta.setUTCHours(0, 0, 0, 0);
  return new Date(jakarta.getTime() - 7 * 3600_000);
}

/** Pilih driver berikutnya yang adil untuk satu order, atau null. */
async function pilihDriver(order: {
  id: number; nikPemesan: string; ditolakDriverIds: string | null;
  latAmbil: number | null; lngAmbil: number | null;
}) {
  const ditolak = parseDitolak(order.ditolakDriverIds);
  const kandidat = await prisma.driverOjek.findMany({
    where: {
      status: "AKTIF",
      online: true,
      nik: { not: order.nikPemesan },
      ...(ditolak.length ? { id: { notIn: ditolak } } : {}),
    },
  });
  if (!kandidat.length) return null;

  // Driver sibuk (pegang order aktif) atau sedang memegang tawaran
  // order lain tidak boleh ditawari lagi.
  const [sibuk, ditawari] = await Promise.all([
    prisma.orderOjek.findMany({
      where: { status: { in: ["DIAMBIL", "DIANTAR"] }, driverId: { in: kandidat.map((d) => d.id) } },
      select: { driverId: true },
    }),
    prisma.orderOjek.findMany({
      where: {
        status: "MENCARI_DRIVER",
        id: { not: order.id },
        tawaranDriverId: { in: kandidat.map((d) => d.id) },
        tawaranSampai: { gt: new Date() },
      },
      select: { tawaranDriverId: true },
    }),
  ]);
  const terlarang = new Set([
    ...sibuk.map((o) => o.driverId),
    ...ditawari.map((o) => o.tawaranDriverId),
  ]);
  const bebas = kandidat.filter((d) => !terlarang.has(d.id));
  if (!bebas.length) return null;

  const hariIni = awalHariJakarta();
  const statistik = await Promise.all(
    bebas.map(async (d) => {
      const [terakhir, selesaiHariIni] = await Promise.all([
        prisma.orderOjek.findFirst({
          where: { driverId: d.id, status: { in: ["DIAMBIL", "DIANTAR", "SELESAI"] } },
          orderBy: { diambilPada: "desc" },
          select: { diambilPada: true },
        }),
        prisma.orderOjek.count({
          where: { driverId: d.id, status: "SELESAI", selesaiPada: { gte: hariIni } },
        }),
      ]);
      return {
        driver: d,
        terakhirDapat: terakhir?.diambilPada?.getTime() ?? 0,
        selesaiHariIni,
        jarak: jarakKm(d.lat, d.lng, order.latAmbil, order.lngAmbil) ?? Number.POSITIVE_INFINITY,
      };
    }),
  );
  statistik.sort(
    (a, b) =>
      a.terakhirDapat - b.terakhirDapat ||
      a.selesaiHariIni - b.selesaiHariIni ||
      a.jarak - b.jarak ||
      a.driver.id - b.driver.id,
  );
  return statistik[0].driver;
}

/**
 * Majukan dispatch semua order MENCARI_DRIVER: tawaran kedaluwarsa
 * dicatat sebagai penolakan lalu dipindah; order tanpa tawaran
 * ditawarkan ke driver adil berikutnya. Idempoten dan aman dipanggil
 * dari request mana pun.
 */
export async function prosesDispatch(): Promise<void> {
  const sekarang = new Date();
  const antre = await prisma.orderOjek.findMany({
    where: { status: "MENCARI_DRIVER" },
    orderBy: { createdAt: "asc" },
    take: 50,
  });
  for (const order of antre) {
    let ditolak = parseDitolak(order.ditolakDriverIds);
    const tawaranAktif =
      order.tawaranDriverId != null &&
      order.tawaranSampai != null &&
      order.tawaranSampai > sekarang;

    if (tawaranAktif) {
      // Pastikan driver yang ditawari masih layak; kalau ia offline /
      // dinonaktifkan / jadi sibuk, tawaran dicabut tanpa menghukumnya.
      const d = await prisma.driverOjek.findUnique({ where: { id: order.tawaranDriverId! } });
      const sibuk = d
        ? await prisma.orderOjek.count({
            where: { driverId: d.id, status: { in: ["DIAMBIL", "DIANTAR"] } },
          })
        : 1;
      if (d && d.status === "AKTIF" && d.online && sibuk === 0) continue;
      await prisma.orderOjek.update({
        where: { id: order.id },
        data: { tawaranDriverId: null, tawaranSampai: null },
      });
    } else if (order.tawaranDriverId != null) {
      // Timeout: catat supaya tidak ditawarkan ulang ke orang yang sama.
      if (!ditolak.includes(order.tawaranDriverId)) ditolak = [...ditolak, order.tawaranDriverId];
      await prisma.orderOjek.update({
        where: { id: order.id },
        data: {
          tawaranDriverId: null,
          tawaranSampai: null,
          ditolakDriverIds: ditolak.join(","),
        },
      });
    }

    const segar = await prisma.orderOjek.findUnique({ where: { id: order.id } });
    if (!segar || segar.status !== "MENCARI_DRIVER" || segar.tawaranDriverId != null) continue;
    const pilihan = await pilihDriver(segar);
    if (!pilihan) continue; // tidak ada driver bebas: order antre, status tetap terlihat pemesan
    // Atomik: hanya berhasil bila belum ada tawaran lain yang nyangkut.
    await prisma.orderOjek.updateMany({
      where: { id: order.id, status: "MENCARI_DRIVER", tawaranDriverId: null },
      data: {
        tawaranDriverId: pilihan.id,
        tawaranSampai: new Date(Date.now() + DURASI_TAWARAN_DETIK * 1000),
      },
    });
  }
}

/**
 * Tampilan tawaran SEBELUM diterima: alamat persis, nama, dan WA
 * pemesan/pembeli TIDAK dikirim (privasi). Driver hanya melihat jenis,
 * area antar, titik ambil (toko/jemput kasar), jarak, dan ongkir.
 */
export function tampilTawaran(order: {
  id: number; kodeTiket: string; jenis: string; sumber: string;
  namaToko: string | null; ringkasanItem: string | null;
  titikJemput: string; areaAntar: string | null; zona: string; tarif: number;
  latAmbil: number | null; lngAmbil: number | null;
  tawaranSampai: Date | null; createdAt: Date;
}, driverLat: number | null, driverLng: number | null) {
  return {
    id: order.id,
    kodeTiket: order.kodeTiket,
    jenis: order.jenis,
    sumber: order.sumber,
    namaToko: order.namaToko,
    ringkasanItem: order.ringkasanItem,
    titikAmbil: order.titikJemput,
    areaAntar: order.areaAntar,
    zona: order.zona,
    tarif: order.tarif,
    latAmbil: order.latAmbil,
    lngAmbil: order.lngAmbil,
    jarakKeAmbilKm: jarakKm(driverLat, driverLng, order.latAmbil, order.lngAmbil),
    tawaranSampai: order.tawaranSampai,
    createdAt: order.createdAt,
  };
}

export function koordinatValid(lat: unknown, lng: unknown): { lat: number; lng: number } | null {
  const la = Number(lat);
  const ln = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null;
  if (la < -11 || la > 6 || ln < 95 || ln > 141) return null; // wilayah Indonesia
  return { lat: la, lng: ln };
}
