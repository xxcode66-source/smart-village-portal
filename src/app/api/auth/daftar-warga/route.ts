import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { batasi, responsTerlaluBanyak } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const { nik, tanggalLahir, noHp, password } = await req.json().catch(() => ({}));
  if (!/^\d{16}$/.test(String(nik ?? ""))) return NextResponse.json({ error: "NIK harus 16 digit angka." }, { status: 400 });
  if (!tanggalLahir || !noHp || !password || String(password).length < 6) {
    return NextResponse.json({ error: "Tanggal lahir, No. HP, dan password (min. 6 karakter) wajib diisi." }, { status: 400 });
  }
  const batas = batasi(req, "daftar-warga", String(nik), { maksPerIp: 10, maksPerIdentifier: 5, jendelaMenit: 60 });
  if (!batas.boleh) return responsTerlaluBanyak(batas.tungguDetik);
  const penduduk = await prisma.penduduk.findUnique({ where: { nik: String(nik) } });
  // Pesan generik: jangan bocorkan apakah NIK terdaftar atau tanggalnya yang salah.
  const tgl = penduduk ? penduduk.tanggalLahir.toISOString().slice(0, 10) : null;
  if (!penduduk || penduduk.statusPenduduk !== "AKTIF" || tgl !== String(tanggalLahir)) {
    return NextResponse.json({ error: "Data tidak cocok dengan data kependudukan desa. Periksa NIK dan tanggal lahir, atau hubungi perangkat desa." }, { status: 400 });
  }
  const ada = await prisma.akunWarga.findUnique({ where: { nik: penduduk.nik } });
  if (ada && ada.status === "AKTIF")
    return NextResponse.json({ error: "NIK ini sudah terdaftar dan aktif. Silakan login, atau pakai Lupa Password." }, { status: 409 });
  if (ada && ada.status === "MENUNGGU")
    return NextResponse.json({ error: "Pendaftaran NIK ini sudah masuk dan sedang menunggu acc perangkat desa. Tunggu kabar lewat nomor HP Anda, atau tanyakan ke RT setempat." }, { status: 409 });
  const hp = String(noHp).replace(/[^\d+]/g, "");
  if (hp.replace(/\D/g, "").length < 9 || hp.length > 20) return NextResponse.json({ error: "Nomor HP tidak valid." }, { status: 400 });
  // v10: akun baru MENUNGGU acc perangkat desa (menu Pendaftaran Warga).
  // Yang pernah ditolak boleh daftar ulang; antrean mulai dari awal lagi.
  const data = {
    noHp: hp,
    passwordHash: await bcrypt.hash(String(password), 10),
    status: "MENUNGGU" as never,
    catatanAdmin: null,
    diputuskanOleh: null,
    diputuskanPada: null,
  };
  if (ada) await prisma.akunWarga.update({ where: { nik: penduduk.nik }, data });
  else await prisma.akunWarga.create({ data: { nik: penduduk.nik, ...data } });
  return NextResponse.json({
    ok: true,
    menunggu: true,
    nama: penduduk.namaLengkap,
    wilayah: `${penduduk.dusun} RT ${penduduk.rt}/RW ${penduduk.rw}`,
    pesan: `Pendaftaran ${penduduk.namaLengkap} (${penduduk.dusun} RT ${penduduk.rt}/RW ${penduduk.rw}) diterima dan menunggu acc perangkat desa. Setelah di-acc, login memakai NIK + password yang baru dibuat. Bila ditolak, alasannya terlihat saat mencoba login.`,
  });
}
