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
    // v5 contoh rapi: SPPT belum tertaut NIK (buat latihan tombol Tautkan Manual -> H. Mahmud).
    { nop: "320000000300300040", namaWpSppt: "H. Mahmud", alamatObjek: "Jl. Kenanga No. 21, Dusun 3", dusun: "Dusun 3", rw: "004", rt: "003", luasBumi: 320, luasBangunan: 140, nikPemilik: null, nominal: 275000, tunggakan: [2026] },
    // v5 contoh mutasi: SPPT masih nama pemilik lama, pemilik aktual Fitri (jual beli contoh),
    // Rudi jadi riwayat lama. Buat latihan tombol Mutasi Pemilik A -> B.
    { nop: "320000000200600050", namaWpSppt: "Pemilik Lama (Contoh Mutasi)", alamatObjek: "Jl. Melati No. 9, Dusun 2", dusun: "Dusun 2", rw: "006", rt: "001", luasBumi: 160, luasBangunan: 80, nikPemilik: "3200000000000012", nominal: 135000, tunggakan: [] as number[], riwayat: { nik: "3200000000000011", keterangan: "Contoh mutasi (jual beli): berpindah ke Fitri Rahmawati, dicatat perangkat desa. Data dummy." } },
    { nop: "320000000100200060", namaWpSppt: "Rina Prasetyo", alamatObjek: "Warung Jl. Contoh No. 8, Dusun 1", dusun: "Dusun 1", rw: "002", rt: "002", luasBumi: 90, luasBangunan: 60, nikPemilik: "3200000000000005", nominal: 95000, tunggakan: [] as number[] },
  ];
  for (const s of sppt) {
    await prisma.pbbSppt.upsert({
      where: { nop: s.nop }, update: {},
      create: { nop: s.nop, namaWpSppt: s.namaWpSppt, alamatObjek: s.alamatObjek, dusun: s.dusun, rw: s.rw, rt: s.rt, luasBumi: s.luasBumi, luasBangunan: s.luasBangunan },
    });
    if (s.nikPemilik) {
      await prisma.pbbKepemilikan.upsert({
        where: { nikPemilik_nop: { nikPemilik: s.nikPemilik, nop: s.nop } },
        update: { statusKepemilikan: "AKTIF" },
        create: { nikPemilik: s.nikPemilik, nop: s.nop, statusKepemilikan: "AKTIF", keterangan: s.namaWpSppt.includes("pemilik lama") ? "SPPT masih atas nama pemilik lama; pemilik aktual Budi Santoso." : null },
      });
    }
    const riwayat = (s as { riwayat?: { nik: string; keterangan: string } }).riwayat;
    if (riwayat) {
      await prisma.pbbKepemilikan.upsert({
        where: { nikPemilik_nop: { nikPemilik: riwayat.nik, nop: s.nop } },
        update: { statusKepemilikan: "RIWAYAT_LAMA", keterangan: riwayat.keterangan },
        create: { nikPemilik: riwayat.nik, nop: s.nop, statusKepemilikan: "RIWAYAT_LAMA", keterangan: riwayat.keterangan },
      });
    }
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

  // ===== v2: profil desa, berita, galeri, marketplace, setoran PBB, laporan, dokumen contoh =====
  // Semua isi di bawah CONTOH bebas — ganti lewat menu admin Konten Publik.
  await prisma.profilDesa.upsert({
    where: { id: 1 }, update: {},
    create: {
      id: 1,
      visi: "Terwujudnya Desa Kasomalang Kulon yang mandiri, sejahtera, dan berdaya saing melalui pelayanan publik yang transparan dan berbasis digital. (Contoh — sesuaikan dengan visi resmi desa)",
      misi: "1. Meningkatkan kualitas pelayanan administrasi desa yang cepat, mudah, dan transparan.\n2. Mendorong ekonomi warga melalui pemberdayaan UMKM dan marketplace desa.\n3. Meningkatkan pembangunan infrastruktur dan lingkungan yang bersih dan sehat.\n4. Memperkuat partisipasi warga dalam musyawarah dan pengawasan pembangunan.\n5. Melestarikan budaya gotong royong dan kearifan lokal. (Contoh — sesuaikan dengan misi resmi desa)",
      sambutanKades: "Assalamu'alaikum warahmatullahi wabarakatuh. Selamat datang di portal resmi desa kami. Melalui portal ini, warga dapat mengurus surat, melihat data bantuan, membayar PBB lewat RT, sampai berjualan produk UMKM — semua lebih dekat dari genggaman. Kritik dan saran warga kami terima lewat menu Laporan. (Contoh sambutan — ganti dengan sambutan resmi)",
      namaKades: "Kepala Desa (Contoh)",
      sejarah: "Desa Kasomalang Kulon berada di Kecamatan Kasomalang, Kabupaten Subang, Jawa Barat, terdiri dari 3 dusun, 7 RW, dan 29 RT. (Contoh ringkasan — lengkapi dengan sejarah resmi desa)",
      alamatKantor: "Kantor Desa Kasomalang Kulon, Kecamatan Kasomalang, Kabupaten Subang",
      telepon: "08xx-xxxx-xxxx (contoh)",
      email: "desa@contoh.id",
      jamLayanan: "Senin–Jumat 08.00–15.00 WIB",
    },
  });

  const beritaContoh = [
    { judul: "Musyawarah Desa Bahas APBDes Tahun Berjalan", kategori: "Pemerintahan", ringkasan: "Perangkat desa, BPD, dan perwakilan RT/RW membahas prioritas pembangunan dan transparansi anggaran. (Berita contoh)", isi: "Musyawarah Desa (Musdes) digelar di Balai Desa dan dihadiri perangkat desa, BPD, ketua RT/RW, serta perwakilan warga dari 3 dusun.\n\nAgenda utama adalah pembahasan APBDes tahun berjalan: prioritas pembangunan jalan lingkungan, drainase, pemberdayaan UMKM, dan bantuan sosial.\n\nWarga dapat melihat ringkasan transparansi PBB dan agenda desa langsung di portal ini. (Isi berita contoh — ganti dengan berita asli lewat menu admin Konten Publik.)" },
    { judul: "Marketplace Desa Resmi Dibuka untuk UMKM Warga", kategori: "Ekonomi", ringkasan: "Warga kini bisa memajang produk UMKM di portal desa. Daftar lewat akun warga, produk tampil setelah disetujui admin. (Berita contoh)", isi: "Pemerintah desa membuka Marketplace Desa sebagai etalase produk warga: hasil kebun, makanan olahan, kerajinan, dan jasa.\n\nCara berjualan: masuk Portal Warga, buka menu Toko, isi nama produk, harga, dan nomor WhatsApp. Produk tampil di portal publik setelah diverifikasi admin desa agar tidak ada produk fiktif.\n\nPembeli menghubungi penjual langsung lewat WhatsApp. (Berita contoh.)" },
    { judul: "Pembayaran PBB Kini Bisa Lewat RT dengan Bukti Foto", kategori: "Pelayanan", ringkasan: "Warga membayar PBB ke RT di lapangan, bukti foto dikirim ke aplikasi, RT menyetor ke desa, desa memverifikasi. (Berita contoh)", isi: "Mulai sekarang pembayaran PBB tidak harus datang ke kantor desa. Warga membayar ke ketua RT setempat, lalu bukti pembayaran difoto dan dikirim ke aplikasi atas nama dan NIK pembayar.\n\nKetua RT kemudian menyetorkan uangnya ke desa. Setelah desa memverifikasi (approve), tagihan PBB warga otomatis tercatat LUNAS dan bisa dilihat di Portal Warga.\n\nBila ada selisih nominal, desa dapat menolak setoran dengan catatan alasan agar diperbaiki. (Berita contoh.)" },
    { judul: "Kerja Bakti dan Posyandu Rutin Tiap Dusun", kategori: "Kegiatan", ringkasan: "Jadwal posyandu balita dan kerja bakti lingkungan diumumkan di menu Agenda portal desa. (Berita contoh)", isi: "Kegiatan rutin desa meliputi posyandu balita, posbindu, dan kerja bakti membersihkan saluran air di tiap dusun.\n\nJadwal lengkap dapat dilihat pada bagian Agenda Desa di halaman utama portal ini, lengkap dengan lokasi dan penanggung jawab. (Berita contoh.)" },
  ];
  for (const b of beritaContoh) {
    const ada = await prisma.beritaDesa.findFirst({ where: { judul: b.judul } });
    if (!ada) await prisma.beritaDesa.create({ data: b });
  }

  const galeriContoh = [
    { judul: "Balai Desa Kasomalang Kulon", kategori: "Fasilitas", deskripsi: "Pusat pelayanan dan musyawarah warga. (Foto contoh — ganti foto asli lewat admin)" },
    { judul: "Musyawarah Desa (Musdes)", kategori: "Pemerintahan", deskripsi: "Pembahasan APBDes bersama BPD dan RT/RW. (Contoh)" },
    { judul: "Posyandu Balita Dusun 1", kategori: "Kesehatan", deskripsi: "Penimbangan dan imunisasi balita. (Contoh)" },
    { judul: "Kerja Bakti Lingkungan", kategori: "Kegiatan", deskripsi: "Bersih-bersih saluran air antar-RT. (Contoh)" },
    { judul: "Produk UMKM Warga", kategori: "Ekonomi", deskripsi: "Hasil kebun dan olahan warga di marketplace desa. (Contoh)" },
    { judul: "Hamparan Sawah Desa", kategori: "Alam", deskripsi: "Lahan pertanian warga Kasomalang Kulon. (Contoh)" },
  ];
  for (const g of galeriContoh) {
    const ada = await prisma.galeriDesa.findFirst({ where: { judul: g.judul } });
    if (!ada) await prisma.galeriDesa.create({ data: g });
  }

  const produkContoh = [
    { namaProduk: "Kopi Robusta Sangrai 250 gram (Contoh)", kategori: "Makanan & Minuman", harga: 35000, satuan: "pack", stok: 40, deskripsi: "Kopi robusta sangrai medium dari kebun warga. Contoh produk marketplace — ganti dengan produk asli.", namaPenjual: "Budi Santoso (Contoh)", nikPenjual: "3200000000000001", latToko: -6.7195, lngToko: 107.8195, dusun: "Dusun 1", rw: "001", rt: "001", noWa: "081200000001", status: "DISETUJUI" as const },
    { namaProduk: "Keripik Singkong Balado 200 gram (Contoh)", kategori: "Makanan & Minuman", harga: 15000, satuan: "pack", stok: 100, deskripsi: "Keripik singkong renyah bumbu balado, produksi rumahan. Contoh produk.", namaPenjual: "Rina Prasetyo (Contoh)", nikPenjual: "3200000000000005", latToko: -6.7205, lngToko: 107.8205, dusun: "Dusun 1", rw: "002", rt: "002", noWa: "081200000002", status: "DISETUJUI" as const },
    { namaProduk: "Beras Premium Hasil Panen 5 kg (Contoh)", kategori: "Hasil Tani", harga: 68000, satuan: "karung", stok: 25, deskripsi: "Beras pulen hasil panen sawah desa, digiling segar. Contoh produk.", namaPenjual: "Joko Prasetyo (Contoh)", dusun: "Dusun 1", rw: "002", rt: "002", noWa: "081200000003", status: "DISETUJUI" as const },
    { namaProduk: "Anyaman Bambu Serbaguna (Contoh)", kategori: "Kerajinan", harga: 45000, satuan: "pcs", stok: 15, deskripsi: "Anyaman bambu buatan pengrajin desa untuk wadah dan hiasan. Contoh produk.", namaPenjual: "Hj. Aminah (Contoh)", dusun: "Dusun 3", rw: "004", rt: "003", noWa: "081200000004", status: "DISETUJUI" as const },
    { namaProduk: "Jasa Servis Motor Panggilan (Contoh)", kategori: "Jasa", harga: 50000, satuan: "kunjungan", stok: null, deskripsi: "Servis ringan motor panggilan se-desa, harga mulai. Contoh produk jasa.", namaPenjual: "Rudi Hartono (Contoh)", dusun: "Dusun 1", rw: "001", rt: "001", noWa: "081200000005", status: "DISETUJUI" as const },
    { namaProduk: "Madu Hutan Murni 350 ml (Contoh)", kategori: "Makanan & Minuman", harga: 95000, satuan: "botol", stok: 12, deskripsi: "Madu hutan murni tanpa campuran. Contoh produk.", namaPenjual: "Fitri Rahmawati (Contoh)", dusun: "Dusun 2", rw: "006", rt: "001", noWa: "081200000006", status: "DISETUJUI" as const },
  ];
  for (const p of produkContoh) {
    const ada = await prisma.produkUmkm.findFirst({ where: { namaProduk: p.namaProduk } });
    if (!ada) await prisma.produkUmkm.create({ data: p });
    else if ((p as { nikPenjual?: string }).nikPenjual && !ada.nikPenjual)
      await prisma.produkUmkm.update({
        where: { id: ada.id },
        data: {
          nikPenjual: (p as { nikPenjual?: string }).nikPenjual,
          latToko: (p as { latToko?: number }).latToko ?? null,
          lngToko: (p as { lngToko?: number }).lngToko ?? null,
        },
      });
  }

  // Contoh setoran PBB menunggu verifikasi desa: Joko (tunggakan 2025) bayar ke RT.
  const setoranAda = await prisma.pbbSetoran.findFirst({ where: { nop: "320000000100200020", tahun: 2025 } });
  if (!setoranAda) {
    await prisma.pbbSetoran.create({
      data: {
        nop: "320000000100200020", tahun: 2025, nikPembayar: "3200000000000004", namaPembayar: "Joko Prasetyo",
        nominal: 120000, keterangan: "Contoh: warga bayar tunai ke RT di lapangan, bukti foto menyusul dari RT.",
        sumber: "RT", status: "MENUNGGU_DESA", diajukanOleh: "Ketua RT 2 RW 2 (Contoh)",
      },
    });
  }

  const laporanAda = await prisma.laporanWarga.findFirst({ where: { judul: "Lampu jalan mati di dekat pos ronda (Contoh)" } });
  if (!laporanAda) {
    await prisma.laporanWarga.create({
      data: { nikPelapor: "3200000000000001", namaPelapor: "Budi Santoso", kategori: "Infrastruktur", judul: "Lampu jalan mati di dekat pos ronda (Contoh)", isi: "Lampu penerangan jalan di dekat pos ronda RT 001 sudah mati tiga malam. Mohon diperbaiki. (Laporan contoh)", lokasi: "Dusun 1 RT 001/RW 001", status: "BARU" },
    });
  }

  // Dokumen contoh bebas isi (poin Bos: buatkan contoh dokumen, lihat hasilnya).
  const suratContoh = [
    { nomorSurat: "002/510/I/2026", kodeKlasifikasi: "510", jenisSurat: "Surat Keterangan Usaha", nikPemohon: "3200000000000005", perihal: "Keterangan usaha warung kelontong (CONTOH)", isiSuratJson: { keperluan: "Pengajuan kredit usaha rakyat (contoh)", catatan: "Dokumen contoh bebas isi" } },
    { nomorSurat: "003/460/I/2026", kodeKlasifikasi: "460", jenisSurat: "SKTM", nikPemohon: "3200000000000004", perihal: "Keterangan tidak mampu (CONTOH)", isiSuratJson: { keperluan: "Keringanan biaya pendidikan anak (contoh)", catatan: "Dokumen contoh bebas isi" } },
    { nomorSurat: "004/474/I/2026", kodeKlasifikasi: "474", jenisSurat: "Surat Keterangan Kelahiran", nikPemohon: "3200000000000003", perihal: "Keterangan kelahiran (CONTOH)", isiSuratJson: { keperluan: "Pembuatan akta kelahiran (contoh)", catatan: "Dokumen contoh bebas isi" } },
  ];
  for (const s of suratContoh) {
    const ada = await prisma.suratKeluar.findFirst({ where: { nomorSurat: s.nomorSurat } });
    if (!ada) await prisma.suratKeluar.create({ data: { ...s, statusPengajuan: "SELESAI", createdBy: admin?.id ?? null } });
  }
  const arsipContoh = [
    { judulDokumen: "Contoh Berita Acara Musdes APBDes 2026", kategori: "BERITA_ACARA" as const, nomorDokumen: "BA/01/2026", tahun: 2026, fileUrl: "/dokumen-contoh", tags: "contoh,musdes" },
    { judulDokumen: "Contoh LKPJ Kepala Desa 2025", kategori: "LKPJ" as const, nomorDokumen: "LKPJ/2025", tahun: 2025, fileUrl: "/dokumen-contoh", tags: "contoh,lkpj" },
    { judulDokumen: "Contoh Perdes APBDes 2026 (ringkasan publik)", kategori: "PERDES" as const, nomorDokumen: "02/2026", tahun: 2026, fileUrl: "/dokumen-contoh", tags: "contoh,perdes,apbdes" },
  ];
  for (const a of arsipContoh) {
    const ada = await prisma.arsipDokumen.findFirst({ where: { judulDokumen: a.judulDokumen } });
    if (!ada) await prisma.arsipDokumen.create({ data: { ...a, uploadedBy: admin?.id ?? null } });
  }

  // v3 contoh histori: 1 warga pindah (dengan tujuan) + 1 warga meninggal.
  // Datanya tetap ada sebagai histori pernah terdaftar di Kasomalang Kulon.
  const pendudukRiwayat = [
    { nik: "3200000000000013", noKk: "3200000000000107", namaLengkap: "Dedi Kurniawan (Contoh Pindah)", tempatLahir: "Contoh", tanggalLahir: "1992-04-10", jenisKelamin: "Laki-laki", agama: "Islam", pendidikan: "SMK", pekerjaan: "Karyawan Swasta", statusPerkawinan: "Belum Kawin", hubunganKeluarga: "Kepala Keluarga", namaAyah: "Kurnia", namaIbu: "Titin", dusun: "Dusun 2", rw: "005", rt: "002", alamatLengkap: "Jl. Melati No. 12, Dusun 2 (alamat asal)", statusPenduduk: "PINDAH" as const, tanggalStatus: new Date("2025-08-17"), tujuanPindah: "Kota Bandung, Jawa Barat (contoh)", keteranganStatus: "Pindah mengikuti pekerjaan — data contoh." },
    { nik: "3200000000000014", noKk: "3200000000000108", namaLengkap: "Wiryo Saputra (Contoh Meninggal)", tempatLahir: "Contoh", tanggalLahir: "1948-01-05", jenisKelamin: "Laki-laki", agama: "Islam", pendidikan: "SD", pekerjaan: "Petani", statusPerkawinan: "Cerai Mati", hubunganKeluarga: "Kepala Keluarga", namaAyah: "Saputra", namaIbu: "Warsi", dusun: "Dusun 3", rw: "004", rt: "001", alamatLengkap: "Jl. Kenanga No. 5, Dusun 3", statusPenduduk: "MENINGGAL" as const, tanggalStatus: new Date("2025-11-02"), tujuanPindah: null, keteranganStatus: "Meninggal dunia — data contoh, histori tetap tersimpan." },
  ];
  for (const p of pendudukRiwayat) {
    await prisma.penduduk.upsert({
      where: { nik: p.nik },
      update: { statusPenduduk: p.statusPenduduk, tanggalStatus: p.tanggalStatus, tujuanPindah: p.tujuanPindah, keteranganStatus: p.keteranganStatus },
      create: { ...p, tanggalLahir: new Date(p.tanggalLahir) },
    });
    const adaRiwayat = await prisma.riwayatPenduduk.findFirst({ where: { nik: p.nik, jenis: p.statusPenduduk } });
    if (!adaRiwayat) {
      await prisma.riwayatPenduduk.create({
        data: { nik: p.nik, jenis: p.statusPenduduk, tanggal: p.tanggalStatus, tujuan: p.tujuanPindah, keterangan: p.keteranganStatus, dicatatOleh: "Seed data contoh" },
      });
    }
  }


  // ===== v10 contoh: antrean pendaftaran, struktur organisasi, tarif +
  // driver ojek, penyaluran bansos, kode tiket/verifikasi surat contoh =====
  // 1 pendaftar MENUNGGU acc (Sari) supaya menu Pendaftaran Warga langsung
  // bisa dicoba; akun Budi tetap AKTIF.
  await prisma.akunWarga.upsert({
    where: { nik: "3200000000000002" },
    update: {},
    create: { nik: "3200000000000002", passwordHash: hash("warga123"), noHp: "081200000002", status: "MENUNGGU" as never },
  });

  const perangkatContoh = [
    { nama: "Kepala Desa (Contoh)", jabatan: "Kepala Desa", kategori: "KADES", urutan: 1 },
    { nama: "Sekretaris Desa (Contoh)", jabatan: "Sekretaris Desa", kategori: "SEKDES", urutan: 2 },
    { nama: "Kaur Keuangan (Contoh)", jabatan: "Kaur Keuangan", kategori: "KAUR_KASI", urutan: 3 },
    { nama: "Kasi Pelayanan (Contoh)", jabatan: "Kasi Pelayanan", kategori: "KAUR_KASI", urutan: 4 },
    { nama: "Kadus Dusun 1 (Contoh)", jabatan: "Kepala Dusun 1", kategori: "KADUS", dusun: "Dusun 1", urutan: 5 },
    { nama: "Kadus Dusun 2 (Contoh)", jabatan: "Kepala Dusun 2", kategori: "KADUS", dusun: "Dusun 2", urutan: 6 },
    { nama: "Kadus Dusun 3 (Contoh)", jabatan: "Kepala Dusun 3", kategori: "KADUS", dusun: "Dusun 3", urutan: 7 },
    { nama: "Ketua RW 001 (Contoh)", jabatan: "Ketua RW 001", kategori: "RW", dusun: "Dusun 1", rw: "001", urutan: 8 },
    { nama: "Ketua RT 001/RW 001 (Contoh)", jabatan: "Ketua RT 001", kategori: "RT", dusun: "Dusun 1", rw: "001", rt: "001", urutan: 9 },
  ];
  for (const pr of perangkatContoh) {
    const ada = await prisma.perangkatDesa.findFirst({ where: { jabatan: pr.jabatan } });
    if (!ada) await prisma.perangkatDesa.create({ data: pr });
  }

  const tarifContoh = [
    { zona: "DALAM_DUSUN", label: "Dalam satu dusun", nominal: 5000, urutan: 1 },
    { zona: "ANTAR_DUSUN", label: "Antar dusun (dalam desa)", nominal: 10000, urutan: 2 },
    { zona: "KE_KECAMATAN", label: "Ke kecamatan / luar desa dekat", nominal: 20000, urutan: 3 },
  ];
  for (const t of tarifContoh) {
    await prisma.tarifOjek.upsert({ where: { zona: t.zona }, update: {}, create: t });
  }

  // Driver contoh aktif + online (Rudi, montir) dan 1 menunggu acc (Joko).
  await prisma.driverOjek.upsert({
    where: { nik: "3200000000000011" },
    update: {},
    create: {
      nik: "3200000000000011", nama: "Rudi Hartono (Contoh Driver)", noWa: "081200000005",
      motor: "Honda Beat (Contoh)", platNomor: "T 0000 XX", dusun: "Dusun 1", rw: "001", rt: "001",
      status: "AKTIF" as never, online: true,
    },
  });
  await prisma.driverOjek.upsert({
    where: { nik: "3200000000000004" },
    update: {},
    create: {
      nik: "3200000000000004", nama: "Joko Prasetyo (Contoh)", noWa: "081200000003",
      motor: "Yamaha Mio (Contoh)", platNomor: "T 0001 XX", dusun: "Dusun 1", rw: "002", rt: "002",
      status: "MENUNGGU" as never, online: false,
    },
  });

  // Contoh riwayat penyaluran untuk bansos PKH Budi.
  const pkhBudi = await prisma.bansosWarga.findFirst({ where: { nik: "3200000000000001", jenisBantuan: "PKH" } });
  if (pkhBudi) {
    const adaPenyaluran = await prisma.penyaluranBansos.findFirst({ where: { bansosId: pkhBudi.id } });
    if (!adaPenyaluran) {
      await prisma.penyaluranBansos.create({
        data: {
          bansosId: pkhBudi.id, tanggal: new Date(), bentuk: "Tunai (Contoh)", nominal: 200000,
          keterangan: "Contoh penyaluran — ganti dengan data asli lewat menu admin Bansos.",
          dicatatOleh: "Seed data contoh",
        },
      });
    }
  }

  // v12/v13 contoh: 2 driver aktif tambahan + akun warga driver/penjual
  // (password warga123) supaya dispatch adil & delivery bisa dicoba.
  await prisma.driverOjek.upsert({
    where: { nik: "3200000000000012" },
    update: {},
    create: {
      nik: "3200000000000012", nama: "Fitri Rahmawati (Contoh Driver)", noWa: "081200000006",
      motor: "Yamaha NMAX (Contoh)", platNomor: "T 0002 XX", dusun: "Dusun 2", rw: "006", rt: "001",
      status: "AKTIF" as never, online: true, lat: -6.721, lng: 107.821,
    },
  });
  await prisma.driverOjek.upsert({
    where: { nik: "3200000000000006" },
    update: {},
    create: {
      nik: "3200000000000006", nama: "Agus Wijaya (Contoh Driver)", noWa: "081200000007",
      motor: "Honda Vario (Contoh)", platNomor: "T 0003 XX", dusun: "Dusun 2", rw: "003", rt: "001",
      status: "AKTIF" as never, online: false,
    },
  });
  for (const nik of ["3200000000000011", "3200000000000012", "3200000000000005", "3200000000000006"]) {
    await prisma.akunWarga.upsert({
      where: { nik },
      // Akun contoh demo: password selalu warga123 supaya bisa dicoba.
      update: { passwordHash: hash("warga123"), status: "AKTIF" as never },
      create: { nik, passwordHash: hash("warga123"), noHp: "081200000099" },
    });
  }

  // ===== v15 contoh hidup (permintaan Bos): ada warga yang bikin surat
  // dan ada warga yang pesan ojek. Keduanya data dummy berlabel CONTOH,
  // idempoten lewat kode tiket tetap, supaya antrean admin & halaman
  // ojek langsung ada isinya untuk dicoba/didemokan.
  const fotoContoh = (label: string) =>
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400">` +
        `<rect width="640" height="400" fill="#fef3c7"/>` +
        `<rect x="24" y="24" width="592" height="352" rx="24" fill="none" stroke="#d97706" stroke-width="6" stroke-dasharray="14 10"/>` +
        `<text x="320" y="175" text-anchor="middle" font-family="sans-serif" font-size="44" font-weight="bold" fill="#92400e">${label}</text>` +
        `<text x="320" y="235" text-anchor="middle" font-family="sans-serif" font-size="28" fill="#92400e">CONTOH / DUMMY — BUKAN DOKUMEN ASLI</text>` +
        `</svg>`,
    );

  // 1) Warga bikin surat: Rina Prasetyo mengajukan Surat Keterangan Usaha
  //    dari Portal Warga -> status DIAJUKAN_WARGA, belum bernomor, masuk
  //    antrean admin menu Surat (tab Buatan Warga) lengkap dengan foto
  //    KTP+KK placeholder contoh dan kode tiket SRT-CTH15A.
  const pengajuanContohAda = await prisma.suratKeluar.findUnique({
    where: { kodeTiket: "SRT-CTH15A" },
  });
  if (!pengajuanContohAda) {
    await prisma.suratKeluar.create({
      data: {
        kodeKlasifikasi: "517",
        jenisSurat: "Surat Keterangan Usaha",
        nikPemohon: "3200000000000005",
        perihal: "Keterangan usaha warung kelontong (CONTOH pengajuan warga)",
        isiSuratJson: {
          keperluan: "Pengajuan KUR (contoh)",
          catatan: "Contoh pengajuan warga dari seed demo — silakan diproses/ditolak untuk latihan.",
          template: {
            templateId: "usaha",
            nilai: {
              nama: "Rina Prasetyo",
              nik: "3200000000000005",
              tempatLahir: "Contoh",
              tanggalLahir: "1982-04-18",
              jenisKelamin: "Perempuan",
              agama: "Islam",
              pekerjaan: "Pedagang",
              alamat: "Jl. Contoh No. 8, RT 002/RW 002, Dusun 1, Desa Kasomalang Kulon",
              jenisUsaha: "warung kelontong (contoh)",
              tempatUsaha: "Jl. Contoh No. 8, RT 002/RW 002, Dusun 1, Desa Kasomalang Kulon",
              sejakTahun: "2018",
              keperluan: "Pengajuan KUR (contoh)",
            },
            penandatangan: { jabatan: "Sekretaris Desa", nama: "Apipudin, S.IP" },
            tanggalSurat: new Date().toISOString().slice(0, 10),
          },
        },
        fotoKtp: fotoContoh("FOTO KTP"),
        fotoKk: fotoContoh("FOTO KK"),
        statusPengajuan: "DIAJUKAN_WARGA" as never,
        kodeTiket: "SRT-CTH15A",
      },
    });
  }

  // 2) Warga pesan ojek: Budi Santoso order antar orang, sudah diambil
  //    driver contoh Rudi Hartono -> tampil di Portal Warga Budi, di
  //    dashboard driver Rudi, dan di admin Ojek. Kode tiket OJK-CTH15B.
  const driverRudi = await prisma.driverOjek.findUnique({
    where: { nik: "3200000000000011" },
  });
  const orderContohAda = await prisma.orderOjek.findUnique({
    where: { kodeTiket: "OJK-CTH15B" },
  });
  if (!orderContohAda) {
    await prisma.orderOjek.create({
      data: {
        kodeTiket: "OJK-CTH15B",
        nikPemesan: "3200000000000001",
        namaPemesan: "Budi Santoso",
        noWaPemesan: "081200000001",
        jenis: "ANTAR_ORANG" as never,
        titikJemput: "Rumah Budi, Jl. Contoh No. 1, Dusun 1 RT 001/RW 001 (contoh)",
        tujuan: "Kantor Desa Kasomalang Kulon (contoh)",
        zona: "ANTAR_DUSUN",
        tarif: 10000,
        catatan: "Contoh order ojek warga dari seed demo.",
        areaAntar: "Dusun 1 RT 001/RW 001",
        status: "DIAMBIL" as never,
        driverId: driverRudi?.id ?? null,
        diambilPada: new Date(),
      },
    });
  }

  console.log("Seed selesai v15: + contoh pengajuan surat warga (Rina, SRT-CTH15A, DIAJUKAN_WARGA) & contoh order ojek warga (Budi -> driver Rudi, OJK-CTH15B, DIAMBIL). Seed selesai v10: + antrean pendaftaran contoh, struktur organisasi contoh, tarif & driver ojek contoh, penyaluran bansos contoh. " +
    " 14 penduduk dummy (12 aktif + 1 contoh pindah + 1 contoh meninggal), 9 akun perangkat, 1 akun warga, bansos, 7 SPPT PBB dummy rapi (2019-2026, 1 belum tertaut + 1 contoh mutasi), surat, jadwal, arsip, profil/berita/galeri/marketplace/setoran/laporan contoh, histori pindah/meninggal v3.");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
