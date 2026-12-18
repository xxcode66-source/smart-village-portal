// Seed data DUMMY untuk pengujian lokal. Semua NIK/nama di bawah ini fiktif.
// Password awal (WAJIB diganti sebelum dipakai beneran): lihat README.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const hash = (p: string) => bcrypt.hashSync(p, 10);

const penduduk = [
  // KK 1 — Dusun 1 RT 001 RW 001
  { nik: "3200000000000001", noKk: "3200000000000101", namaLengkap: "Budi Santoso", tempatLahir: "Contoh", tanggalLahir: "1985-03-12", jenisKelamin: "Laki-laki", agama: "Islam", pendidikan: "SMA", pekerjaan: "Petani", statusPerkawinan: "Kawin", hubunganKeluarga: "Kepala Keluarga", namaAyah: "Slamet", namaIbu: "Wagiyem", dusun: "Dusun 1", rw: "001", rt: "001", alamatLengkap: "Jl. Contoh No. 1, Dusun 1" },
  { nik: "3200000000000002", noKk: "3200000000000101", namaLengkap: "Sari Wulandari", tempatLahir: "Contoh", tanggalLahir: "1988-07-25", jenisKelamin: "Perempuan", agama: "Islam", pendidikan: "SMA", pekerjaan: "Ibu Rumah Tangga", statusPerkawinan: "Kawin", hubunganKeluarga: "Istri", namaAyah: "Darmo", namaIbu: "Painem", dusun: "Dusun 1", rw: "001", rt: "001", alamatLengkap: "Jl. Contoh No. 1, Dusun 1" },
  { nik: "3200000000000003", noKk: "3200000000000101", namaLengkap: "Andi Santoso", tempatLahir: "Contoh", tanggalLahir: "2012-01-30", jenisKelamin: "Laki-laki", agama: "Islam", pendidikan: "SD", pekerjaan: "Pelajar", statusPerkawinan: "Belum Kawin", hubunganKeluarga: "Anak", namaAyah: "Budi Santoso", namaIbu: "Sari Wulandari", dusun: "Dusun 1", rw: "001", rt: "001", alamatLengkap: "Jl. Contoh No. 1, Dusun 1" },
  // KK 2 — Dusun 1 RT 002 RW 002
  { nik: "3200000000000004", noKk: "3200000000000102", namaLengkap: "Joko Prasetyo", tempatLahir: "Contoh", tanggalLahir: "1979-11-05", jenisKelamin: "Laki-laki", agama: "Islam", pendidikan: "SMP", pekerjaan: "Buruh Tani", statusPerkawinan: "Kawin", hubunganKeluarga: "Kepala Keluarga", namaAyah: "Karto", namaIbu: "Suminah", dusun: "Dusun 1", rw: "002", rt: "002", alamatLengkap: "Jl. Contoh No. 8, Dusun 1" },
  { nik: "3200000000000005", noKk: "3200000000000102", namaLengkap: "Rina Prasetyo", tempatLahir: "Contoh", tanggalLahir: "1982-04-18", jenisKelamin: "Perempuan", agama: "Islam", pendidikan: "SMP", pekerjaan: "Pedagang", statusPerkawinan: "Kawin", hubunganKeluarga: "Istri", namaAyah: "Marto", namaIbu: "Kasiyem", dusun: "Dusun 1", rw: "002", rt: "002", alamatLengkap: "Jl. Contoh No. 8, Dusun 1" },
  // KK 3 — Dusun 2 RT 001 RW 003
  { nik: "3200000000000006", noKk: "3200000000000103", namaLengkap: "Agus Wijaya", tempatLahir: "Contoh", tanggalLahir: "1990-09-09", jenisKelamin: "Laki-laki", agama: "Kristen", pendidikan: "S1", pekerjaan: "Guru", statusPerkawinan: "Kawin", hubunganKeluarga: "Kepala Keluarga", namaAyah: "Hendra Wijaya", namaIbu: "Lilis", dusun: "Dusun 2", rw: "003", rt: "001", alamatLengkap: "Jl. Melati No. 3, Dusun 2" },
  { nik: "3200000000000007", noKk: "3200000000000103", namaLengkap: "Dewi Wijaya", tempatLahir: "Contoh", tanggalLahir: "1993-12-01", jenisKelamin: "Perempuan", agama: "Kristen", pendidikan: "S1", pekerjaan: "Perawat", statusPerkawinan: "Kawin", hubunganKeluarga: "Istri", namaAyah: "Bambang", namaIbu: "Ratna", dusun: "Dusun 2", rw: "003", rt: "001", alamatLengkap: "Jl. Melati No. 3, Dusun 2" },
  { nik: "3200000000000008", noKk: "3200000000000103", namaLengkap: "Putri Wijaya", tempatLahir: "Contoh", tanggalLahir: "2018-06-15", jenisKelamin: "Perempuan", agama: "Kristen", pendidikan: "Belum Sekolah", pekerjaan: "Belum Bekerja", statusPerkawinan: "Belum Kawin", hubunganKeluarga: "Anak", namaAyah: "Agus Wijaya", namaIbu: "Dewi Wijaya", dusun: "Dusun 2", rw: "003", rt: "001", alamatLengkap: "Jl. Melati No. 3, Dusun 2" },
  // KK 4 — Dusun 3 RT 003 RW 004
  { nik: "3200000000000009", noKk: "3200000000000104", namaLengkap: "H. Mahmud", tempatLahir: "Contoh", tanggalLahir: "1965-02-20", jenisKelamin: "Laki-laki", agama: "Islam", pendidikan: "SMA", pekerjaan: "Wiraswasta", statusPerkawinan: "Kawin", hubunganKeluarga: "Kepala Keluarga", namaAyah: "Abdullah", namaIbu: "Fatimah", dusun: "Dusun 3", rw: "004", rt: "003", alamatLengkap: "Jl. Kenanga No. 21, Dusun 3" },
  { nik: "3200000000000010", noKk: "3200000000000104", namaLengkap: "Hj. Aminah", tempatLahir: "Contoh", tanggalLahir: "1968-08-14", jenisKelamin: "Perempuan", agama: "Islam", pendidikan: "SMA", pekerjaan: "Ibu Rumah Tangga", statusPerkawinan: "Kawin", hubunganKeluarga: "Istri", namaAyah: "Usman", namaIbu: "Khadijah", dusun: "Dusun 3", rw: "004", rt: "003", alamatLengkap: "Jl. Kenanga No. 21, Dusun 3" },
  { nik: "3200000000000011", noKk: "3200000000000105", namaLengkap: "Rudi Hartono", tempatLahir: "Contoh", tanggalLahir: "1995-05-27", jenisKelamin: "Laki-laki", agama: "Islam", pendidikan: "SMK", pekerjaan: "Montir", statusPerkawinan: "Belum Kawin", hubunganKeluarga: "Kepala Keluarga", namaAyah: "Hartono", namaIbu: "Yuni", dusun: "Dusun 1", rw: "001", rt: "001", alamatLengkap: "Jl. Contoh No. 15, Dusun 1" },
  { nik: "3200000000000012", noKk: "3200000000000106", namaLengkap: "Fitri Rahmawati", tempatLahir: "Contoh", tanggalLahir: "2000-10-03", jenisKelamin: "Perempuan", agama: "Islam", pendidikan: "S1", pekerjaan: "Karyawan Swasta", statusPerkawinan: "Belum Kawin", hubunganKeluarga: "Kepala Keluarga", namaAyah: "Rahmat", namaIbu: "Nani", dusun: "Dusun 2", rw: "006", rt: "001", alamatLengkap: "Jl. Melati No. 9, Dusun 2" },
];

async function main() {
  for (const p of penduduk) {
    await prisma.penduduk.upsert({
      where: { nik: p.nik },
      update: {},
      create: { ...p, tanggalLahir: new Date(p.tanggalLahir) },
    });
  }

  const users = [
    { username: "admin", nama: "Sekretaris Desa (Super Admin)", role: "SUPER_ADMIN" as const, password: "admin123" },
    { username: "kades", nama: "Kepala Desa", role: "KADES" as const, password: "kades123" },
    { username: "kadus1", nama: "Kadus Dusun 1", role: "KADUS" as const, password: "kadus123", wilayahDusun: "Dusun 1" },
    { username: "kadus2", nama: "Kadus Dusun 2", role: "KADUS" as const, password: "kadus123", wilayahDusun: "Dusun 2" },
    { username: "kadus3", nama: "Kadus Dusun 3", role: "KADUS" as const, password: "kadus123", wilayahDusun: "Dusun 3" },
    { username: "rw1", nama: "Ketua RW 1", role: "RW" as const, password: "rw12345", wilayahDusun: "Dusun 1", wilayahRw: "001" },
    { username: "rw3", nama: "Ketua RW 3", role: "RW" as const, password: "rw12345", wilayahDusun: "Dusun 2", wilayahRw: "003" },
    { username: "rw4", nama: "Ketua RW 4", role: "RW" as const, password: "rw12345", wilayahDusun: "Dusun 3", wilayahRw: "004" },
    { username: "rt1-1", nama: "Ketua RT 1 RW 1", role: "RT" as const, password: "rt12345", wilayahDusun: "Dusun 1", wilayahRw: "001", wilayahRt: "001" },
  ];
  for (const u of users) {
    await prisma.user.upsert({
      where: { username: u.username },
      update: {},
      create: { username: u.username, nama: u.nama, role: u.role, passwordHash: hash(u.password), wilayahDusun: u.wilayahDusun ?? null, wilayahRw: u.wilayahRw ?? null, wilayahRt: u.wilayahRt ?? null },
    });
  }

  // Akun warga contoh: Budi Santoso, login NIK + warga123
  await prisma.akunWarga.upsert({
    where: { nik: "3200000000000001" },
    update: {},
    create: { nik: "3200000000000001", passwordHash: hash("warga123"), noHp: "081200000001" },
  });

  const bansos = [
    { nik: "3200000000000001", jenisBantuan: "PBI_KIS" as const, nomorKartu: "0001234567890", tahunMulai: 2021 },
    { nik: "3200000000000001", jenisBantuan: "PKH" as const, nomorKartu: "PKH-0001", tahunMulai: 2022 },
    { nik: "3200000000000004", jenisBantuan: "BPNT" as const, nomorKartu: "BPNT-0004", tahunMulai: 2020 },
    { nik: "3200000000000009", jenisBantuan: "BLT_DD" as const, nomorKartu: null, tahunMulai: 2023 },
  ];
  for (const b of bansos) {
    const ada = await prisma.bansosWarga.findFirst({ where: { nik: b.nik, jenisBantuan: b.jenisBantuan } });
    if (!ada) await prisma.bansosWarga.create({ data: { ...b, statusAktif: true } });
  }

  // PBB multi-SPPT: Budi punya 2 NOP; NOP kedua masih atas nama pemilik lama.
  const sppt = [
    { nop: "320000000100100010", namaWpSppt: "Budi Santoso", alamatObjek: "Jl. Contoh No. 1, Dusun 1", dusun: "Dusun 1", rw: "001", rt: "001", luasBumi: 200, luasBangunan: 90, nikPemilik: "3200000000000001", nominal: 150000, tunggakan: [2020] },
    { nop: "320000000100100011", namaWpSppt: "Slamet (pemilik lama)", alamatObjek: "Sawah Blok A, Dusun 1", dusun: "Dusun 1", rw: "001", rt: "001", luasBumi: 1500, luasBangunan: 0, nikPemilik: "3200000000000001", nominal: 85000, tunggakan: [] as number[] },
    { nop: "320000000100200020", namaWpSppt: "Joko Prasetyo", alamatObjek: "Jl. Contoh No. 8, Dusun 1", dusun: "Dusun 1", rw: "002", rt: "002", luasBumi: 180, luasBangunan: 70, nikPemilik: "3200000000000004", nominal: 120000, tunggakan: [2025, 2026] },
    { nop: "320000000200100030", namaWpSppt: "Agus Wijaya", alamatObjek: "Jl. Melati No. 3, Dusun 2", dusun: "Dusun 2", rw: "003", rt: "001", luasBumi: 250, luasBangunan: 110, nikPemilik: "3200000000000006", nominal: 210000, tunggakan: [] as number[] },
  ];
  for (const s of sppt) {
    await prisma.pbbSppt.upsert({
      where: { nop: s.nop }, update: {},
      create: { nop: s.nop, namaWpSppt: s.namaWpSppt, alamatObjek: s.alamatObjek, dusun: s.dusun, rw: s.rw, rt: s.rt, luasBumi: s.luasBumi, luasBangunan: s.luasBangunan },
    });
    await prisma.pbbKepemilikan.upsert({
      where: { nikPemilik_nop: { nikPemilik: s.nikPemilik, nop: s.nop } }, update: {},
      create: { nikPemilik: s.nikPemilik, nop: s.nop, statusKepemilikan: "AKTIF", keterangan: s.namaWpSppt.includes("pemilik lama") ? "SPPT masih atas nama pemilik lama; pemilik aktual Budi Santoso." : null },
    });
    for (let tahun = 2019; tahun <= 2026; tahun++) {
      const lunas = !s.tunggakan.includes(tahun);
      await prisma.pbbTagihan.upsert({
        where: { nop_tahun: { nop: s.nop, tahun } }, update: {},
        create: { nop: s.nop, tahun, nominalPajak: s.nominal, statusBayar: lunas ? "LUNAS" : "BELUM_BAYAR", tanggalBayar: lunas ? new Date(`${tahun}-08-15`) : null },
      });
    }
  }

  const admin = await prisma.user.findUnique({ where: { username: "admin" } });
  const suratAda = await prisma.suratKeluar.findFirst({ where: { nomorSurat: "001/470/I/2026" } });
  if (!suratAda) {
    await prisma.suratKeluar.create({
      data: {
        nomorSurat: "001/470/I/2026", kodeKlasifikasi: "470", jenisSurat: "Surat Keterangan Domisili",
        nikPemohon: "3200000000000001", perihal: "Keterangan domisili Budi Santoso",
        isiSuratJson: { keperluan: "Persyaratan administrasi", catatan: "Data dummy seed" },
        statusPengajuan: "SELESAI", createdBy: admin?.id ?? null,
      },
    });
  }

  const jadwal = [
    { judulKegiatan: "Musyawarah Desa (Musdes) APBDes", kategori: "MUSYAWARAH" as const, tanggalMulai: new Date(Date.now() + 3 * 864e5), tanggalSelesai: new Date(Date.now() + 3 * 864e5 + 3 * 36e5), lokasi: "Balai Desa", deskripsi: "Pembahasan APBDes tahun berjalan.", penanggungJawab: "Kepala Desa" },
    { judulKegiatan: "Posyandu Balita Dusun 1", kategori: "POSYANDU" as const, tanggalMulai: new Date(Date.now() + 5 * 864e5), tanggalSelesai: new Date(Date.now() + 5 * 864e5 + 2 * 36e5), lokasi: "Posyandu Dusun 1", deskripsi: "Penimbangan dan imunisasi.", penanggungJawab: "Kader Posyandu" },
    { judulKegiatan: "Kerja Bakti Lingkungan", kategori: "KEGIATAN_WARGA" as const, tanggalMulai: new Date(Date.now() + 7 * 864e5), tanggalSelesai: new Date(Date.now() + 7 * 864e5 + 4 * 36e5), lokasi: "Seluruh dusun", deskripsi: "Bersih-bersih saluran air.", penanggungJawab: "Ketua RW" },
  ];
  for (const j of jadwal) {
    const ada = await prisma.jadwalDesa.findFirst({ where: { judulKegiatan: j.judulKegiatan } });
    if (!ada) await prisma.jadwalDesa.create({ data: j });
  }

  const arsipAda = await prisma.arsipDokumen.findFirst({ where: { judulDokumen: "Perdes Contoh APBDes 2026" } });
  if (!arsipAda) {
    await prisma.arsipDokumen.create({
      data: { judulDokumen: "Perdes Contoh APBDes 2026", kategori: "APBDes", nomorDokumen: "01/2026", tahun: 2026, fileUrl: "/api/arsip/file/contoh-apbdes.pdf", tags: "apbdes,2026", uploadedBy: admin?.id ?? null },
    });
  }

  console.log("Seed selesai: 12 penduduk dummy, 9 akun perangkat, 1 akun warga, bansos, 4 SPPT PBB (2019-2026), surat, jadwal, arsip.");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
