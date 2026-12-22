# Smart Village Portal

Sistem Informasi Manajemen & Pelayanan Desa Terintegrasi berbasis **Next.js (App Router) + TypeScript + Tailwind CSS + Framer Motion + Prisma ORM + MySQL (XAMPP)**. NIK 16 digit adalah pusat data (Single Source of Truth) yang menghubungkan kependudukan, bansos, PBB multi-SPPT, persuratan, e-arsip, dan jadwal desa.

> Desa: **Kasomalang Kulon, Kecamatan Kasomalang, Kabupaten Subang** — 3 dusun, 7 RW, 29 RT (Dusun 1: RW 1–2; Dusun 2: RW 3 & 6; Dusun 3: RW 4, 5, 7; rincian RT di `src/lib/wilayah.ts`). Identitas ini tampil di portal publik & kop surat, diatur lewat `.env`.

## v14 (23 Des 2026) — Login Driver khusus + pesan error daftar driver

Bos bingung karena belum ada pintu "login sebagai driver" dan pendaftaran
driver yang ditolak hanya terlihat sebagai `400` di console:

- **Halaman `/login-driver`** khusus driver (menu Jelajahi → Login Driver,
  tombol di `/driver`, `/ojek`, dan `/login-warga`). Akunnya tetap satu
  dengan Portal Warga (NIK + password yang sama, status driver AKTIF yang
  membedakan), tapi setelah login langsung masuk Dashboard Driver — tidak
  mampir dashboard warga dulu. `/login-warga?next=/driver` juga didukung.
- **Error daftar driver tampil di dekat form**: `400` dari
  `POST /api/ojek/driver` artinya motor/plat kosong atau no. WA tidak valid
  (harus HP Indonesia diawali `08`). Sekarang divalidasi sebelum kirim dan
  pesan server (mis. sudah terdaftar/menunggu acc) tampil di form itu
  sendiri, bukan cuma di console browser.

## v12+v13 (23 Des 2026) — modul driver mandiri, dispatch adil, marketplace delivery + maps, navbar baru

Bos bilang "gas semuanya" + navbar publik diperbaiki:

- **Navbar publik dibenahi**: desktop hanya 5 menu utama (Beranda,
  Layanan, Marketplace, Ojek Desa, Berita) + dropdown **Jelajahi**
  (Visi & Misi, Perangkat Desa, Galeri, Agenda, Cek Status, Dashboard
  Driver), tanpa emoji berjejer. HP: header ringkas + hamburger drawer
  berkelompok; chip menu geser yang dobel dengan bottom nav dibuang.
- **Dashboard driver mandiri** (`/driver`, khusus HP): tombol
  online/offline besar, layar tawaran order hitung mundur 35 detik,
  order aktif, riwayat, penghasilan hari ini/bulan ini/total, profil
  motor/plat/WA. Backend khusus `/api/driver` dengan izin role driver
  dikunci server (bukan driver/menunggu acc/ditolak ditolak). Tetap satu
  server, satu database, satu login Portal Warga.
- **Dispatch adil anti-rebutan**: model siapa-cepat-dia-dapat dicoret.
  Order ditawarkan eksklusif ke **satu** driver online selama 35 detik;
  urutan adil = paling lama tidak dapat order, lalu order hari ini
  paling sedikit, lalu terdekat ke titik ambil. Ditolak/timeout pindah
  ke driver berikutnya dan tidak ditawarkan ulang ke penolak. Driver
  sibuk/offline/pemesan sendiri dilewati. Alamat persis + WA pemesan
  hanya tampil setelah tawaran diterima.
- **Marketplace delivery**: di detail produk ada **Pesan + Diantar
  Driver Desa** — isi jumlah, alamat + pin titik antar, zona ongkir.
  Pesanan masuk toko (`MENUNGGU_TOKO`); penjual menekan **Siap Diambil**
  di panel Pesanan Delivery halaman Marketplace, lalu sistem otomatis
  menawarkan bergilir ke driver online untuk mengambil di toko
  (kode ambil) dan mengantar ke pembeli. Checkout dobel tidak dobel
  (kunci idempoten). Bayar tunai: barang ke toko/driver + ongkir driver.
- **Maps titik ambil & antar**: Leaflet + OpenStreetMap (gratis, tanpa
  API key), pin bisa diklik/digeser, tombol Pakai Lokasi Saya, dan
  tombol Buka/Rute di Google Maps untuk arahan jalan. Lokasi driver
  hanya dikirim saat menekan online (bukan tracking background);
  alamat teks + patokan tetap utama.
- Kolom baru `order_ojek` (tawaran/dispatch, sumber marketplace, pin
  ambil/antar, kode ambil, kunci idempoten), `driver_ojek.lat/lng`,
  `produk_umkm.lat_toko/lng_toko`, status `MENUNGGU_TOKO`, jenis
  `DELIVERY_MARKETPLACE`: di MySQL/XAMPP lokal jalankan sekali
  `npx prisma db push`.

## v10 (23 Des 2026) — acc pendaftaran, bansos dikelola, QR surat, cek status, struktur organisasi, Ojek & Antar Desa

Pilihan Bos dari daftar kekurangan v9.1, dieksekusi setelah Bos bilang
"gas eksekusi". Urutan v10a inti lalu v10b ojek dalam satu rilis:

- **Pendaftaran warga pakai acc/tolak**: akun baru berstatus `MENUNGGU` dan
  **belum bisa login** sebelum diterima. Menu admin **Pendaftaran Warga**
  menampilkan nama, dusun, RT/RW, nomor HP (tombol WA), dan tanggal daftar;
  tombol **Terima** / **Tolak wajib alasan** (alasan terlihat warga saat
  mencoba login; yang ditolak boleh daftar ulang). RT/RW hanya melihat
  pendaftar wilayahnya, keputusan oleh Kadus/admin desa. Akun lama tetap
  aktif. Antrean juga muncul di dashboard admin.
- **Bansos dikelola admin**: menu **Bansos** untuk tambah/ubah/nonaktifkan
  penerima (NIK, jenis, nomor kartu, tahun mulai) + **catat riwayat
  penyaluran** (tanggal, bentuk, nominal, pencatat). Warga melihat
  bantuannya + riwayat penyaluran di Portal Warga → Akun. Tulis hanya
  Super Admin/Kades/Kadus; RT/RW melihat wilayahnya.
- **QR verifikasi surat**: surat selesai mendapat kode verifikasi acak;
  QR tampil di lembar surat tercetak (admin) dan di riwayat surat warga.
  Scan membuka `/verifikasi/[kode]` yang hanya membuktikan nomor, jenis,
  nama tersensor sebagian, dusun, dan tanggal terbit — **tanpa NIK/isi
  surat**. Kode palsu/diubah terbaca tidak valid.
- **Lupa password**: halaman `/lupa-password` (NIK + HP terdaftar) masuk
  **antrean reset admin** di menu Pendaftaran Warga; password baru
  ditetapkan Super Admin lalu disampaikan lewat WA. Respons publik selalu
  generik (tidak membocorkan NIK terdaftar/tidaknya). Bukan reset mandiri
  modal NIK+HP.
- **Cek status tanpa login**: `/cek-status` memakai **kode tiket + NIK**
  (surat `SRT-…`, laporan `LPR-…`, order ojek `OJK-…`) dan hanya
  menampilkan status + timeline, dengan rate limit. Kode tiket tampil di
  riwayat Portal Warga.
- **Tombol Chat WA marketplace diperbesar**: hijau WA, besar, selalu
  terlihat di tiap kartu produk dan di detail produk.
- **Struktur organisasi + foto perangkat**: halaman publik
  `/struktur-organisasi` (Kades, Sekdes, Kaur/Kasi, Kadus, RW, RT) dan
  menu admin **Struktur Organisasi** untuk kelola nama/jabatan/foto/
  wilayah/urutan. Nomor WA hanya tampil bila dicentang tampil.
- **Ojek & Antar Desa** (`/ojek` + tab Ojek Portal Warga): driver warga
  terdaftar mendaftar (motor, plat, WA, foto) lalu **di-acc admin** di menu
  **Ojek & Antar Desa**; driver aktif bisa online/offline sendiri. Warga
  order antar orang / antar barang / titip belanja dengan titik jemput,
  tujuan, dan **tarif tetap per zona** (dalam dusun / antar dusun / ke
  kecamatan; nominal awal contoh dan **bisa diubah admin** di menu yang
  sama). Bayar tunai/transfer langsung ke driver, tanpa pembayaran online.
  Status: mencari driver → diambil (atomik, tidak bisa diambil dua driver)
  → diantar → selesai/batal, tombol Chat WA pemesan↔driver.
- Tabel/kolom baru: `akun_warga.status/catatan_admin/diputuskan_*`,
  `permintaan_reset_password`, `penyaluran_bansos`, `perangkat_desa`,
  `driver_ojek`, `tarif_ojek`, `order_ojek`, `surat_keluar.kode_tiket/
  kode_verifikasi`, `laporan_warga.kode_tiket`: di MySQL/XAMPP lokal
  jalankan sekali `npx prisma db push`.

## v9.1 (22 Des 2026) — UI laporan warga menyesuaikan tampilan RT

Kartu laporan di backend RT/RW/Kadus sebelumnya memakai desain layar lebar
admin desa di kolom HP sempit, jadi kejepit. Sekarang kartu menyesuaikan
**lebar kolomnya** (container query): di RT/RW/Kadus satu kolom ala aplikasi
HP (foto lebar penuh, detail berlabel bertumpuk, chip filter bisa digeser,
tombol aksi besar, judul "Laporan Warga RT Saya" + ringkasan laporan baru),
di admin desa tetap foto di samping detail. Laporan SELESAI/DITOLAK tidak
lagi menampilkan tombol aksi (status final terkunci).

## v9 (22 Des 2026) — Tolak/Minta Perbaikan + edit admin + audit full terintegrasi

- **Minta Perbaikan / Tolak surat warga**: di antrean surat admin ada tombol
  **↩️ Minta Perbaikan** dan **✕ Tolak**, keduanya **wajib alasan** dan alasannya
  terlihat warga di Portal Warga. Minta perbaikan → status `PERLU_PERBAIKAN`,
  warga membetulkan isiannya di portal (foto KTP/KK lama tetap dipakai, boleh
  diganti) lalu **kirim ulang** → status balik `DIAJUKAN_WARGA`. Tolak bersifat
  final. Status `SELESAI`/`DITOLAK` tidak bisa diubah lagi (transisi status
  dijaga server, bukan cuma UI).
- **Admin bisa edit isian surat** sebelum final (tombol **✏️ Edit Isian** di
  antrean): field template + perihal/keperluan. Perubahan tercatat siapa +
  kapan + field apa (`riwayatEdit` + kolom `terakhir_diedit_*`), field wajib
  tidak boleh dikosongkan.
- **Audit full terintegrasi** (semua API/RBAC publik–warga–RT/RW/Kadus/admin,
  PBB, surat, laporan, penduduk/impor, pengajuan, marketplace, arsip, konten,
  jadwal, auth). Yang ditemukan ngaco langsung diperbaiki:
  nominal setoran PBB terkunci ke tagihan (sebelumnya bebas — bisa LUNAS
  padahal setor kurang); wilayah tujuan pengajuan perubahan data wajib
  kombinasi dusun/RW/RT nyata dan RT tidak menyetujui perubahan data;
  laporan ditolak wajib tanggapan & status final tidak dibuka lagi;
  tambah jadwal hanya Super Admin/Kades/Kadus + tanggal divalidasi;
  unggah arsip Kades boleh, tahun & URL dokumen divalidasi; gambar
  konten/marketplace hanya `data:image/`/https; tambah penduduk manual
  memvalidasi jenis kelamin & tanggal lahir; nomor HP daftar warga
  divalidasi; akun warga meninggal tidak bisa login; nomor surat dihitung
  dari nomor terbit tahun berjalan (bukan tanggal pengajuan); antrean
  dashboard menghitung DIAJUKAN + DIPROSES.
- Kolom baru `surat_keluar.catatan_admin`, `terakhir_diedit_oleh`,
  `terakhir_diedit_pada` + status `PERLU_PERBAIKAN`/`DITOLAK`:
  di MySQL/XAMPP lokal jalankan sekali `npx prisma db push`.

## v3 (19 Des 2026) — halaman publik terpisah, animasi 3D, histori penduduk

- **Beranda = insight saja** (dashboard desa 3D melayang, menu cepat, statistik per dusun,
  cuplikan tiap menu). Detailnya masuk **page baru masing-masing**: `/visi-misi`, `/layanan`,
  `/berita` (headline + filter kategori + cari, ala portal berita), `/galeri` (filter + lightbox),
  `/marketplace` (ala Shopee: banner promo, pencarian, chip kategori, urut harga, grid rapat),
  `/agenda` (kartu tanggal + filter kategori).
- **Dua tampilan rapi**: laptop/PC (menu lengkap di atas, grid lebar) dan HP (chip menu geser +
  **bottom nav ala aplikasi** dengan tombol Toko menonjol di tengah).
- **Animasi & desain 3D**: kartu miring 3D saat hover/tekan, panel dashboard miring 3D,
  ikon melayang, efek kilau banner, counter angka; menghormati `prefers-reduced-motion`.
- **NIK anggota keluarga**: di Portal Warga → Akun, tiap anggota 1 KK (kepala keluarga,
  istri/suami, anak, lainnya) tampil dengan **NIK lengkap + tombol salin** dan tanda statusnya.
- **Histori pindah/meninggal**: di Admin → Penduduk → klik warga → tab
  **Histori Pindah/Meninggal**, perangkat wilayahnya bisa menandai **Pindah** (tujuan opsional),
  **Meninggal**, atau **Aktif Kembali** (koreksi). Data tidak dihapus — histori permanen di tabel
  `riwayat_penduduk` (tanggal, tujuan, keterangan, pencatat), daftar penduduk punya filter cepat
  Aktif/Pindah/Meninggal. Seed demo berisi 1 contoh pindah + 1 contoh meninggal.

## v4 (19 Des 2026) — template persuratan resmi + import monografi penduduk

Dari format surat menyurat & data penduduk yang dikirim pemilik desa:

- **Katalog 18 template surat** (`src/lib/template-surat.ts`) di Admin → Persuratan →
  tab **Template Surat**: Domisili, Domisili Lembaga, Usaha, SKTM, Belum Menikah,
  Duda/Janda, Ghaib, Ijin Orang Tua, Beda Nama, Kehilangan, Kematian, Keterangan Umum,
  Beda Luas, Keterangan Tanah, Ahli Waris, Pengumuman, Surat Perintah, Surat Tugas.
  Tiap template: form field → preview lembar surat berkop resmi (lambang Garuda +
  Benteng Pancasila Subang di `public/lambang/`) → **Terbitkan & Simpan** (nomor surat
  otomatis per kode klasifikasi, data template tersimpan di `isiSuratJson.template`
  sehingga bisa dirender ulang persis) → Cetak / Simpan PDF. Penandatangan Kepala Desa /
  Sekretaris Desa bisa diganti di form (nama awal dari env `NEXT_PUBLIC_KEPALA_DESA` /
  `NEXT_PUBLIC_SEKRETARIS_DESA` — sesuaikan dengan SK perangkat terbaru).
  Data pribadi warga dari file sumber **tidak** ikut: template hanya placeholder.
  Pilihan jenis surat di Portal Warga mengikuti katalog ini.
- **Import Monografi (.xlsx/.csv)** di Admin → Penduduk: menerima format data penduduk
  desa (header dua tingkat NO · NIK · KK · NAMA LENGKAP · TEMPAT TGL LAHIR · JK ·
  ALAMAT KAMPUNG/RT/RW · UMUR · SHDK · AGAMA · PENDIDIKAN · PEKERJAAN · AYAH · IBU),
  maks 10.000 baris / 10 MB, dusun diturunkan dari RW, NIK duplikat (di file maupun
  database) dilewati dan dilaporkan per baris — data lama tidak ditimpa.
  Ada tombol **Template Monografi (.xlsx)** untuk unduhan contoh fiktif.
  Status perkawinan tidak ada di format monografi, terisi "-" untuk dilengkapi manual.
  **Data penduduk asli jangan diimpor ke demo publik** — impor di MySQL/XAMPP lokal.

## v5 (19 Des 2026) — PBB rapi: taut NIK, mutasi A→B, modal & zoom

PBB masih **data dummy**, tapi dirapikan:

- **Tambah SPPT** di Admin → PBB: NOP (PBB ID, titik/spasi dibersihkan),
  nama WP, alamat objek, **dropdown dusun → RW → RT** (bukan ketik bebas),
  luas bumi/bangunan, nominal + tagihan mulai tahun, opsional langsung
  **taut ke NIK pemilik** (cari nama/NIK, bukan ketik 16 digit).
- **Taut manual & mutasi pemilik (A → B)**: SPPT belum tertaut tidak muncul
  di Portal Warga siapa pun. RT/perangkat wilayahnya menautkan dari tombol
  di kartu; kalau berpindah tangan (jual-beli/waris/hibah/koreksi), tombol
  **Mutasi Pemilik** mengganti pemilik aktual ke B — A jadi riwayat lama
  (tidak dihapus), B aktif dan PBB-nya muncul di Portal Warga B, tercatat
  di audit log. Ada opsi sekalian mengganti nama WP tampil di sistem;
  nama tercetak di SPPT fisik tetap urusan Bapenda kabupaten.
  RBAC server-side: RT hanya wilayahnya, Kades monitoring.
- **Card PBB baru** (Admin PBB, profil warga, Portal Warga): kepala kartu
  pemilik aktual + NIK + badge tunggakan, chip NOP/wilayah/luas, tahun-tahun
  jadi pil rapi. Klik kartu → **modal detail besar yang bisa di-zoom**.
  Ringkasan SPPT/tertaut/belum tertaut/tunggakan + filter dusun/RW/RT/status.
- **Marketplace**: klik card produk → **modal detail**; klik gambarnya →
  modal gambar **zoom in/out** (tombol +/−, klik gambar, Esc).
- **Galeri**: klik foto → detail + tombol sebelum/sesudah; klik gambar →
  **zoom** yang sama. Foto bukti setoran PBB juga bisa di-zoom.
- Seed dummy PBB jadi 7 SPPT: termasuk 1 contoh **belum tertaut** (latihan
  taut manual) dan 1 contoh **hasil mutasi** (pemilik lama jadi riwayat).

## Cara tercepat: MODE DEMO tanpa XAMPP (data contoh) ⭐

Tidak perlu XAMPP/MySQL sama sekali untuk mencoba. Database demo adalah
satu file SQLite (`prisma/demo.db`) yang dibuat + diisi data dummy
otomatis (14 penduduk contoh: 12 aktif + 1 pindah + 1 meninggal, bansos, PBB, surat, jadwal — semua fiktif).

1. Unzip `smart-village-portal.zip`, buka terminal di foldernya.
   Pastikan Node.js terpasang (`node -v`).
2. Jalankan:

   ```bash
   npm install     # sekali saja
   npm run demo    # setup database contoh + seed + server, satu perintah
   ```

3. Buka http://localhost:3000 — login perangkat desa `admin` / `admin123`,
   atau warga `3200000000000001` / `warga123` (akun dummy lain di tabel bawah).
   Cek database: http://localhost:3000/api/health → `"database": "terhubung"`.
4. Berhenti: `Ctrl+C` di terminal. Jalankan lagi kapan pun dengan `npm run demo`
   (data contoh tidak digandakan). Mau mulai bersih: hapus `prisma/demo.db`,
   lalu `npm run demo` lagi.

Catatan mode demo: backup `.sql` belum berlaku (database-nya file
`prisma/demo.db`, salin file itu saja); skema MySQL produksi
(`prisma/schema.prisma`) tidak diubah — skema demo dibuat otomatis di
`prisma/schema.demo.prisma`. **Kalau sudah oke dan mau pindah ke XAMPP:**
jalankan `npm run xampp:setup` dulu (generate ulang client MySQL), lalu
ikuti langkah XAMPP di bawah. Data demo tidak ikut pindah — database MySQL
di-seed ulang / diisi data asli lewat import CSV.

## Menjalankan di lokal (XAMPP di laptop Anda)

XAMPP berjalan di **laptop Anda sendiri** — tim kantor tidak bisa menyalakannya dari jauh.
Yang **wajib menyala hanya MySQL**; Apache hanya diperlukan kalau Anda mau membuka phpMyAdmin.

1. Unzip `smart-village-portal.zip`, buka foldernya, lalu buka terminal di folder itu
   (Windows: klik kanan folder → *Open in Terminal*, atau `cd` ke foldernya).
   Pastikan Node.js sudah terpasang (`node -v`).
2. Buka **XAMPP Control Panel**, klik **Start** pada **MySQL** (Apache opsional, untuk phpMyAdmin di http://localhost/phpmyadmin).
3. Salin `.env.example` menjadi `.env`. Untuk XAMPP bawaan (user `root`, password kosong) isinya sudah pas;
   **ganti `AUTH_SECRET`** dengan teks acak panjang Anda sendiri.
4. Install & siapkan database (sekali saja; database `smart_village` dibuat otomatis oleh Prisma):

   ```bash
   npm install
   npx prisma generate
   npx prisma migrate dev --name init   # atau: npx prisma db push
   npx prisma db seed
   ```

5. Jalankan aplikasi:

   ```bash
   npm run dev
   ```

   Buka http://localhost:3000 — cek koneksi database di http://localhost:3000/api/health
   (`"database": "terhubung"` berarti MySQL XAMPP sudah nyambung).
6. Login perangkat desa pakai akun dummy di bawah, lalu **ganti passwordnya** sebelum data asli masuk.

### Kalau bermasalah

- **`database: belum terhubung` / error koneksi Prisma** — MySQL di XAMPP belum Start, atau `DATABASE_URL` di `.env` tidak cocok (password root XAMPP Anda mungkin tidak kosong; sesuaikan).
- **Port 3306 bentrok** — MySQL lain sudah jalan di laptop; matikan salah satu, atau ganti port MySQL XAMPP dan sesuaikan `DATABASE_URL`.
- **Port 3000 bentrok** — jalankan `npm run dev -- -p 3001` lalu buka http://localhost:3001.
- **Login ditolak "terlalu banyak percobaan" (429)** — rate limit tahap 2; tunggu ±15 menit. Itu memang pengaman, bukan error.

## Tahap 2 — siap data asli & pengaman

- **Rate limit** login perangkat desa, login warga, daftar warga, dan cek NIK publik (per IP + per username/NIK, balas 429 + `Retry-After`). Hitungan in-memory: pas untuk 1 instance lokal; kalau nanti multi-instance, pindahkan ke Redis/database.
- **Import CSV penduduk** di `/admin/penduduk` (Super Admin/Kadus): unduh template → isi di Excel (kolom NIK/No. KK wajib format **Text** agar 16 digit utuh) → simpan CSV → upload. Maks 500 baris/file, pemisah koma atau titik-koma. Setiap baris divalidasi (NIK/KK 16 digit, tanggal `YYYY-MM-DD`, kombinasi dusun/RW/RT sesuai struktur Kasomalang Kulon, wilayah akses pengimpor); baris bermasalah/duplikat dilewati dan dilaporkan per baris, data lama tidak ditimpa.
- **Export CSV penduduk** dari halaman yang sama — hanya wilayah akses Anda (RT hanya RT-nya, dst.), tercatat di audit log.
- **`/api/health`** — cek aplikasi + koneksi MySQL tanpa membocorkan kredensial.

## Akun dummy hasil seed (WAJIB diganti sebelum dipakai beneran)

| Gerbang | Username / NIK | Password | Akses |
|---|---|---|---|
| Perangkat desa | `admin` | `admin123` | SUPER_ADMIN — semua modul + backup .sql |
| Perangkat desa | `kades` | `kades123` | KADES — baca & monitoring |
| Perangkat desa | `kadus1` / `kadus2` / `kadus3` | `kadus123` | KADUS — masing-masing Dusun 1/2/3 |
| Perangkat desa | `rw1` / `rw3` / `rw4` | `rw12345` | RW — contoh RW 1, 3, 4 |
| Perangkat desa | `rt1-1` | `rt12345` | RT — Dusun 1 RW 001 RT 001 |
| Warga | `3200000000000001` | `warga123` | Budi Santoso (dummy) |

Seed juga berisi 12 penduduk dummy, bansos (PBI-KIS/PKH/BPNT/BLT-DD), 4 SPPT PBB dengan histori 2019–2026 (termasuk tunggakan 2020 dan SPPT atas nama pemilik lama), 1 surat selesai, jadwal, dan contoh arsip. Semua NIK/nama dummy dan fiktif.

## Modul

- **Portal publik `/`** — profil desa, statistik penduduk (animated counter), transparansi realisasi PBB, agenda desa, cek NIK terbatas (NIK tersensor, mis. `320000000000****`).
- **Perangkat desa `/login-admin` → `/admin`** — dashboard + grafik PBB per tahun, data penduduk, **Citizen 360°** (biodata/KK, histori surat, aset & matriks PBB 2019–sekarang, bansos, log perubahan), PBB multi-SPPT (cari via NIK/nama pemilik/nama WP SPPT/NOP, catat pelunasan per tahun, cetak tanda terima), persuratan (auto-fill biodata dari NIK, nomor otomatis per kode klasifikasi, preview kop surat, cetak/PDF A4), e-arsip (upload PDF/Office maks 10 MB), jadwal, pengajuan perubahan data, backup `.sql` (Super Admin).
- **Warga `/login-warga`, `/daftar-warga` → `/warga/dashboard`** — daftar divalidasi NIK + tanggal lahir terhadap data penduduk; profil & anggota KK, status bansos, daftar NOP + status PBB per tahun, ajukan surat & pantau status, usulkan pembaruan data.

## Keamanan & privasi

- RBAC difilter **di server**: KADUS/RW/RT hanya melihat wilayahnya (akun terbatas tanpa wilayah = tidak melihat apa-apa, fail-closed). NIK penuh hanya untuk perangkat desa; publik selalu tersensor dan tidak menampilkan bansos/PBB per orang.
- Sesi JWT (cookie httpOnly), password di-hash bcrypt. Login/daftar/cek publik dibatasi rate limit (429 bila percobaan berlebihan). Warga hanya bisa mengakses data NIK-nya sendiri (dari sesi, bukan parameter URL).
- Perubahan data warga memakai whitelist field (NIK/No. KK tidak bisa diubah warga) dan baru diterapkan setelah disetujui perangkat desa.
- Backup memakai `mysqldump` (password lewat env `MYSQL_PWD`, bukan argumen). Di Windows, tambahkan `C:\xampp\mysql\bin` ke PATH agar tombol backup bekerja; alternatifnya export via phpMyAdmin.
- Jangan commit `.env`. Ganti semua password dummy dan `AUTH_SECRET` sebelum data asli masuk.

## Struktur

```
prisma/schema.prisma   # 12 model: users, akun_warga, penduduk, bansos_warga,
                       # pbb_sppt, pbb_kepemilikan, pbb_tagihan_tahunan,
                       # surat_keluar, arsip_dokumen, jadwal_desa,
                       # pengajuan_perubahan_data, activity_logs
prisma/seed.ts         # data dummy lengkap
src/lib/               # prisma client, auth JWT, RBAC wilayah, format
src/app/api/           # auth 2 gerbang, publik, penduduk, pbb, surat,
                       # arsip, jadwal, pengajuan, warga, admin
src/app/               # portal publik, login, dashboard warga & admin
```

## v2 — Perbaikan 19 Des 2026 (10 poin)

1. **Portal publik lengkap**: dashboard landing (statistik + realisasi PBB), visi & misi + sambutan kades + sejarah, layanan, **berita** (halaman detail `/berita/[id]`), **galeri**, **marketplace desa** (filter kategori + cari + tombol WhatsApp penjual), agenda, transparansi PBB, cek NIK tersensor, footer kontak. Isi awal berupa contoh bertanda "(Contoh)" — ganti lewat admin **Konten Publik**.
2. **Backend admin lebih lengkap**: dashboard antrean kerja (setoran PBB, surat, produk pending, laporan, pengajuan), penduduk per dusun, agenda terdekat, audit log; menu baru **Berita, Galeri & Toko** (CRUD + moderasi produk + edit visi misi) dan **Laporan Warga** (tanggapi + status).
3. **Penduduk**: filter dusun/RW/RT/jenis kelamin/status/pekerjaan (tetap diiris wilayah akses), kartu di HP, form tambah lengkap dengan dropdown wilayah berjenjang. **RT/RW/Kadus bisa menambah penduduk di wilayahnya sendiri**; di luar wilayah ditolak server.
4. **PBB setoran lapangan dua tahap**: warga bayar ke RT → bukti foto + nama + NIK masuk aplikasi (RT upload langsung `MENUNGGU_DESA`; warga upload sendiri `MENUNGGU_RT` lalu RT approve/reject) → RT setor uang ke desa → **desa approve = tagihan LUNAS / reject + alasan = tetap belum bayar**. Foto bukti terkompres di browser (maks ±650 KB) dan disimpan di database agar mode demo online tetap jalan.
5. **Persuratan**: menunggu file Excel/Word dari desa sebagai dasar format resmi; struktur jenis surat + nomor otomatis yang ada tetap jalan.
6. **Contoh dokumen**: halaman `/dokumen-contoh` — SK domisili, SKU, SKTM, keterangan kelahiran, berita acara Musdes, tanda terima PBB; isi fiktif, siap cetak/simpan PDF. Seed juga menambah surat & arsip contoh.
7. **Sidebar rapi**: menu berkelompok (Utama / Data & Layanan / Konten Publik), menu aktif jelas, **Keluar + Portal Publik di paling bawah**.
8. **UI/UX**: transisi halus, kartu, badge status baru (MENUNGGU RT/DESA), skeleton, tombol aktif, scroll halus ke section.
9. **Warga di HP**: menu utama **di bawah layar ala aplikasi Android** (Beranda, PBB, Surat, Toko, Laporan, Akun); desktop menu atas. PBB per tahun jadi grid sentuh besar.
10. **Fitur warga bertambah**: beranda ringkasan, upload bukti PBB + status setoran, **jual produk UMKM** (pending → approve admin), **laporan/pengaduan + tanggapan desa**, berita & agenda di beranda, profil/KK/bansos lebih lengkap.

11. **Backend RT/RW/Dusun ala aplikasi HP Android (v7)**: petugas wilayah (Kadus/RW/RT) hanya memakai HP, jadi tampilannya bukan sidebar desktop — **app bar** di atas (judul halaman + nama/jabatan/wilayah), konten **satu kolom seukuran layar HP** (dibuka di laptop pun tetap kolom HP di tengah), **navigasi bawah** Beranda/Warga/PBB/Surat/Lainnya, menu sisanya (Pengajuan, Laporan, Konten/Jadwal/E-Arsip untuk RW/Kadus, Portal Publik, Keluar) di **bottom sheet "Lainnya"**, dashboard menu tile ala aplikasi, target sentuh ≥48px, dan bisa **"Tambah ke layar utama"** (manifest + ikon). Admin desa (Super Admin/Kades) tetap sidebar lebar. Hak akses tidak berubah: RT tetap hanya masyarakat RT-nya.

12. **Kartu setoran PBB, kop Kades, laporan berfoto & surat warga wajib KTP/KK (v8)**: kartu antrean setoran PBB dirombak (kepala kartu nama+status+nominal besar, detail NIK/NOP/WP/wilayah berlabel, panel verifikasi desa dengan Reject aktif setelah alasan diisi). Kop surat: lambang **paling atas pas di tengah kertas** (Kepala Desa = Garuda, Sekretaris Desa = Benteng Pancasila), di bawahnya **KEPALA DESA KASOMALANG KULON / KECAMATAN KASOMALANG / KABUPATEN SUBANG** rata tengah. Laporan warga tampilannya diperbaiki + **foto kejadian opsional** (admin bisa zoom). **Semua pengajuan surat warga** (termasuk Keterangan Tanah) memakai form template yang sama seperti admin — warga isi sendiri, biodata terisi otomatis — dan **wajib upload foto KTP + KK** (ditolak server bila kosong); foto KTP/KK hanya diterima perangkat desa non-RT, RT/warga hanya melihat penanda lampiran. Kolom baru `foto_ktp`, `foto_kk`, `foto_gambar`: jalur MySQL/XAMPP jalankan `npx prisma db push` sekali sebelum pakai.

Akun demo tetap: perangkat `admin/admin123`, RT `rt1-1/rt12345`, warga NIK `3200000000000001`/`warga123` (data contoh).
