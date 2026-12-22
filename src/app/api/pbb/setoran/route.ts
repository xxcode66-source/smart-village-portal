import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ambilSesi } from "@/lib/auth";
import { filterWilayah, dalamWilayah, catatLog } from "@/lib/rbac";

/**
 * Alur setoran PBB lapangan (permintaan Bos 19 Des 2026):
 * 1. Warga bayar ke RT. Bukti foto + nama + NIK masuk aplikasi.
 *    - Di-upload RT atas nama warga  -> langsung MENUNGGU_DESA.
 *    - Di-upload warga sendiri       -> MENUNGGU_RT (RT approve/reject dulu).
 * 2. RT datang ke desa membawa uangnya.
 * 3. Desa (Super Admin/Kades/Kadus) approve -> tagihan LUNAS.
 *    Desa reject + alasan -> tagihan tetap BELUM_BAYAR, setoran DITOLAK.
 */
export async function GET() {
  const sesi = await ambilSesi();
  if (!sesi) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  if (sesi.tipe === "warga") {
    const setoran = await prisma.pbbSetoran.findMany({
      where: { nikPembayar: sesi.nik }, orderBy: { createdAt: "desc" }, take: 50,
    });
    return NextResponse.json({ setoran });
  }
  const wilayah = filterWilayah(sesi);
  const semua = await prisma.pbbSetoran.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  // Saring wilayah lewat SPPT-nya (RT hanya lihat setorannya di RT-nya).
  const nops = [...new Set(semua.map((s) => s.nop))];
  const sppts = await prisma.pbbSppt.findMany({ where: { nop: { in: nops } }, select: { nop: true, dusun: true, rw: true, rt: true, namaWpSppt: true } });
  const peta = new Map(sppts.map((s) => [s.nop, s]));
  const setoran = semua
    .filter((s) => {
      const sppt = peta.get(s.nop);
      return sppt ? dalamWilayah(sesi, sppt) : Object.keys(wilayah).length === 0;
    })
    .map((s) => ({ ...s, namaWpSppt: peta.get(s.nop)?.namaWpSppt ?? null, wilayahSppt: peta.get(s.nop) ?? null }));
  return NextResponse.json({ setoran, role: sesi.role });
}

export async function POST(req: Request) {
  const sesi = await ambilSesi();
  if (!sesi) return NextResponse.json({ error: "Login dulu." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const nop = String(b.nop ?? "").trim();
  const tahun = Number(b.tahun);
  const bukti = b.buktiGambar ? String(b.buktiGambar) : null;
  if (!nop || !tahun) return NextResponse.json({ error: "NOP dan tahun pajak wajib." }, { status: 400 });
  if (bukti && (!bukti.startsWith("data:image/") || bukti.length > 900_000))
    return NextResponse.json({ error: "Foto bukti harus gambar dan tidak terlalu besar (maks ±650 KB setelah kompres)." }, { status: 400 });

  const tagihan = await prisma.pbbTagihan.findUnique({
    where: { nop_tahun: { nop, tahun } },
    include: { sppt: true },
  });
  if (!tagihan) return NextResponse.json({ error: "Tagihan NOP/tahun itu tidak ditemukan." }, { status: 404 });
  if (tagihan.statusBayar === "LUNAS") return NextResponse.json({ error: "Tagihan tahun ini sudah LUNAS." }, { status: 409 });

  const aktif = await prisma.pbbSetoran.findFirst({
    where: { nop, tahun, status: { in: ["MENUNGGU_RT", "MENUNGGU_DESA"] } },
  });
  if (aktif) return NextResponse.json({ error: "Sudah ada setoran menunggu verifikasi untuk NOP/tahun ini. Selesaikan dulu yang itu." }, { status: 409 });

  let nikPembayar: string;
  let namaPembayar: string;
  let sumber: string;
  let status: string;
  let diajukanOleh: string;
  let rtUserId: number | null = null;

  if (sesi.tipe === "warga") {
    nikPembayar = sesi.nik;
    namaPembayar = sesi.nama;
    sumber = "WARGA";
    status = "MENUNGGU_RT";
    diajukanOleh = `${sesi.nama} (warga)`;
    if (!bukti) return NextResponse.json({ error: "Warga wajib melampirkan foto bukti pembayaran ke RT." }, { status: 400 });
  } else {
    if (sesi.role === "KADES") return NextResponse.json({ error: "Kades akses monitoring; pencatatan oleh RT/RW/Kadus/Admin." }, { status: 403 });
    if (!dalamWilayah(sesi, tagihan.sppt)) return NextResponse.json({ error: "SPPT ini di luar wilayah akses Anda." }, { status: 403 });
    nikPembayar = String(b.nikPembayar ?? "").replace(/\D/g, "");
    if (!/^\d{16}$/.test(nikPembayar)) return NextResponse.json({ error: "NIK pembayar harus 16 digit." }, { status: 400 });
    const pembayar = await prisma.penduduk.findUnique({ where: { nik: nikPembayar } });
    if (!pembayar) return NextResponse.json({ error: "NIK pembayar tidak ada di data penduduk." }, { status: 400 });
    namaPembayar = String(b.namaPembayar || pembayar.namaLengkap).slice(0, 150);
    sumber = "RT";
    status = "MENUNGGU_DESA";
    diajukanOleh = sesi.nama;
    rtUserId = sesi.userId;
  }

  const setoran = await prisma.pbbSetoran.create({
    data: {
      nop, tahun, nikPembayar, namaPembayar,
      // Nominal TERKUNCI ke tagihan: setoran yang disetujui desa melunasi
      // tagihan penuh, jadi nominal bebas dari pengirim tidak diterima.
      nominal: tagihan.nominalPajak,
      buktiGambar: bukti,
      keterangan: b.keterangan ? String(b.keterangan).slice(0, 255) : null,
      sumber, status: status as never, diajukanOleh, rtUserId,
    },
  });
  if (sesi.tipe === "admin") await catatLog(sesi.nama, "Kirim setoran PBB ke desa", "pbb", `${nop} ${tahun} a.n. ${namaPembayar}`, sesi.userId);
  return NextResponse.json({ ok: true, setoran });
}

export async function PATCH(req: Request) {
  const sesi = await ambilSesi();
  if (!sesi || sesi.tipe !== "admin") return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const aksi = String(b.aksi ?? ""); // approve-rt | reject-rt | approve-desa | reject-desa
  const setoran = await prisma.pbbSetoran.findUnique({ where: { id: Number(b.id) } });
  if (!setoran) return NextResponse.json({ error: "Setoran tidak ditemukan." }, { status: 404 });
  const sppt = await prisma.pbbSppt.findUnique({ where: { nop: setoran.nop } });
  if (sppt && !dalamWilayah(sesi, sppt)) return NextResponse.json({ error: "Di luar wilayah akses Anda." }, { status: 403 });

  if (aksi === "approve-rt" || aksi === "reject-rt") {
    if (!["RT", "RW", "KADUS", "SUPER_ADMIN"].includes(sesi.role))
      return NextResponse.json({ error: "Approve tahap RT hanya RT/RW/Kadus/Admin wilayahnya." }, { status: 403 });
    if (setoran.status !== "MENUNGGU_RT") return NextResponse.json({ error: "Setoran ini tidak sedang menunggu RT." }, { status: 409 });
    const updated = await prisma.pbbSetoran.update({
      where: { id: setoran.id },
      data: aksi === "approve-rt"
        ? { status: "MENUNGGU_DESA", rtUserId: sesi.userId, diajukanOleh: `${setoran.diajukanOleh} → disetujui ${sesi.nama}` }
        : { status: "DITOLAK", catatanPenolakan: String(b.catatan || "Ditolak RT: bukti/uang belum diterima RT.").slice(0, 255) },
    });
    await catatLog(sesi.nama, aksi === "approve-rt" ? "RT approve setoran PBB" : "RT reject setoran PBB", "pbb", `${setoran.nop} ${setoran.tahun}`, sesi.userId);
    return NextResponse.json({ ok: true, setoran: updated });
  }

  if (aksi === "approve-desa" || aksi === "reject-desa") {
    if (!["SUPER_ADMIN", "KADES", "KADUS"].includes(sesi.role))
      return NextResponse.json({ error: "Verifikasi akhir hanya pihak desa (Super Admin/Kades/Kadus). RT menyetor, desa yang memutuskan." }, { status: 403 });
    if (setoran.status !== "MENUNGGU_DESA") return NextResponse.json({ error: "Setoran ini tidak sedang menunggu verifikasi desa." }, { status: 409 });
    if (aksi === "reject-desa" && !String(b.catatan ?? "").trim())
      return NextResponse.json({ error: "Reject wajib pakai alasan (mis. uang belum diterima / nominal kurang)." }, { status: 400 });

    if (aksi === "approve-desa") {
      const tagihan = await prisma.pbbTagihan.findUnique({ where: { nop_tahun: { nop: setoran.nop, tahun: setoran.tahun } } });
      if (!tagihan) return NextResponse.json({ error: "Tagihan tidak ditemukan." }, { status: 404 });
      if (tagihan.statusBayar === "LUNAS") return NextResponse.json({ error: "Tagihan sudah LUNAS, setoran ganda ditolak sistem." }, { status: 409 });
      if (setoran.nominal !== tagihan.nominalPajak)
        return NextResponse.json({ error: `Nominal setoran (${setoran.nominal}) tidak sama dengan tagihan (${tagihan.nominalPajak}). Reject setoran ini dan minta RT menyetor ulang nominal penuh.` }, { status: 409 });
      const [updated] = await prisma.$transaction([
        prisma.pbbSetoran.update({
          where: { id: setoran.id },
          data: { status: "DISETUJUI", verifikatorDesa: sesi.nama, catatanPenolakan: null },
        }),
        prisma.pbbTagihan.update({
          where: { id: tagihan.id },
          data: { statusBayar: "LUNAS", tanggalBayar: new Date(), kolektorId: setoran.rtUserId, keterangan: `Lunas via setoran RT a.n. ${setoran.namaPembayar} (${setoran.nikPembayar}), diverifikasi ${sesi.nama}` },
        }),
      ]);
      await catatLog(sesi.nama, "Desa approve setoran PBB -> LUNAS", "pbb", `${setoran.nop} ${setoran.tahun} a.n. ${setoran.namaPembayar}`, sesi.userId);
      return NextResponse.json({ ok: true, setoran: updated });
    }

    const updated = await prisma.pbbSetoran.update({
      where: { id: setoran.id },
      data: { status: "DITOLAK", verifikatorDesa: sesi.nama, catatanPenolakan: String(b.catatan).slice(0, 255) },
    });
    await catatLog(sesi.nama, "Desa reject setoran PBB", "pbb", `${setoran.nop} ${setoran.tahun}: ${b.catatan}`, sesi.userId);
    return NextResponse.json({ ok: true, setoran: updated });
  }

  return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
}
