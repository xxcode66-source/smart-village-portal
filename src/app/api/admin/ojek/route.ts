import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { catatLog } from "@/lib/rbac";
import { ambilTarifOjek } from "@/lib/kode";

// v10b admin ojek: acc/tolak/nonaktifkan driver, lihat order, ubah tarif zona.
// Tulis: SUPER_ADMIN/KADES/KADUS. RT/RW tidak mengelola ojek.
const BOLEH_TULIS = ["SUPER_ADMIN", "KADES", "KADUS"];

export async function GET() {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!BOLEH_TULIS.includes(admin.role))
    return NextResponse.json({ error: "Mengelola ojek hanya Super Admin/Kades/Kadus." }, { status: 403 });
  const [driver, order, tarif] = await Promise.all([
    prisma.driverOjek.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 100 }),
    prisma.orderOjek.findMany({
      include: { driver: { select: { nama: true, platNomor: true, noWa: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    ambilTarifOjek(),
  ]);
  return NextResponse.json({
    driver,
    order,
    tarif,
    menunggu: driver.filter((d) => d.status === "MENUNGGU").length,
    orderBerjalan: order.filter((o) => ["MENUNGGU_TOKO", "MENCARI_DRIVER", "DIAMBIL", "DIANTAR"].includes(o.status)).length,
    role: admin.role,
  });
}

export async function PATCH(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!BOLEH_TULIS.includes(admin.role))
    return NextResponse.json({ error: "Mengelola ojek hanya Super Admin/Kades/Kadus." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const aksi = String(b.aksi ?? "");

  if (aksi === "TARIF") {
    const nominal = Math.round(Number(b.nominal));
    if (!Number.isFinite(nominal) || nominal < 0 || nominal > 10_000_000)
      return NextResponse.json({ error: "Nominal tarif tidak valid." }, { status: 400 });
    const tarif = await prisma.tarifOjek.update({
      where: { zona: String(b.zona ?? "") },
      data: { nominal, ...(b.label ? { label: String(b.label).slice(0, 120) } : {}) },
    }).catch(() => null);
    if (!tarif) return NextResponse.json({ error: "Zona tarif tidak ditemukan." }, { status: 404 });
    await catatLog(admin.nama, "Ubah tarif ojek", "ojek", `${tarif.label}: Rp${nominal}`, admin.userId);
    return NextResponse.json({ ok: true, tarif });
  }

  if (aksi === "BATAL_ORDER") {
    const order = await prisma.orderOjek.findUnique({ where: { id: Number(b.id) } });
    if (!order) return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });
    if (["SELESAI", "BATAL"].includes(order.status))
      return NextResponse.json({ error: `Order sudah ${order.status} (final).` }, { status: 409 });
    const updated = await prisma.orderOjek.update({ where: { id: order.id }, data: { status: "BATAL" } });
    await catatLog(admin.nama, "Batalkan order ojek", "ojek", order.kodeTiket, admin.userId);
    return NextResponse.json({ ok: true, order: updated });
  }

  // Keputusan driver: TERIMA / TOLAK / NONAKTIF / AKTIFKAN
  if (!["TERIMA", "TOLAK", "NONAKTIF", "AKTIFKAN"].includes(aksi))
    return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  const driver = await prisma.driverOjek.findUnique({ where: { id: Number(b.id) } });
  if (!driver) return NextResponse.json({ error: "Driver tidak ditemukan." }, { status: 404 });
  const alasan = String(b.alasan ?? "").trim().slice(0, 1000);
  if (aksi === "TOLAK" && alasan.length < 3)
    return NextResponse.json({ error: "Menolak driver wajib pakai alasan." }, { status: 400 });
  if (aksi === "TERIMA" && driver.status !== "MENUNGGU")
    return NextResponse.json({ error: `Driver berstatus ${driver.status}, tidak sedang menunggu acc.` }, { status: 409 });

  const statusBaru =
    aksi === "TERIMA" || aksi === "AKTIFKAN" ? "AKTIF" : aksi === "TOLAK" ? "DITOLAK" : "NONAKTIF";
  const updated = await prisma.driverOjek.update({
    where: { id: driver.id },
    data: {
      status: statusBaru as never,
      online: statusBaru === "AKTIF" ? driver.online : false,
      catatanAdmin: aksi === "TOLAK" || aksi === "NONAKTIF" ? alasan || driver.catatanAdmin : null,
      diputuskanOleh: `${admin.nama} (${admin.role})`,
      diputuskanPada: new Date(),
    },
  });
  await catatLog(admin.nama, `Driver ojek -> ${statusBaru}`, "ojek", `${driver.nama} (${driver.platNomor})${alasan ? `: ${alasan}` : ""}`, admin.userId);
  return NextResponse.json({ ok: true, driver: updated });
}
