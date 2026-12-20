/**
 * Template surat bersih Desa Kasomalang Kulon.
 *
 * Dirapikan dari kumpulan surat-menyurat desa (file Word/Excel pelayanan).
 * Semua data pribadi warga dari file sumber sudah dibuang: isi surat hanya
 * berupa placeholder {kunci} yang diisi lewat form. Kop surat resmi
 * dipertahankan. Nama pejabat adalah KONFIGURASI (env / bisa diganti di
 * form), bukan fakta final — sesuaikan dengan SK perangkat desa terbaru.
 */

export const KOP_SURAT = {
  pemerintah: "Pemerintah Daerah Kabupaten Subang",
  kecamatan: "Kecamatan Kasomalang",
  desa: "Desa Kasomalang Kulon",
  alamat: "Jl. Raya Kasomalang No. 01, Subang 41281",
};

/**
 * Lambang resmi (file di public/lambang/, unggahan Axell 19 Des 2026).
 * Kop surat menampilkan SATU lambang saja di header, mengikuti
 * penandatangan: Kepala Desa = Garuda Pancasila, Sekretaris Desa =
 * Benteng Pancasila Kabupaten Subang. Area tanda tangan tanpa lambang.
 */
export const LAMBANG = {
  garuda: "/lambang/garuda-pancasila.jpg",
  bentengPancasila: "/lambang/benteng-pancasila.png",
};

/** Nama pejabat penandatangan: konfigurasi, dapat diganti lewat env atau form. */
export const PEJABAT = {
  kepalaDesa: process.env.NEXT_PUBLIC_KEPALA_DESA || "H. Amirudin, S.Pd.I",
  sekretarisDesa: process.env.NEXT_PUBLIC_SEKRETARIS_DESA || "Apipudin, S.IP",
};

export type TipeField = "teks" | "tanggal" | "angka" | "textarea" | "pilihan";

export interface FieldSurat {
  kunci: string;
  label: string;
  tipe?: TipeField;
  wajib?: boolean;
  pilihan?: string[];
  placeholder?: string;
  bantuan?: string;
}

/** Blok isi surat. Placeholder ditulis {kunciField}. */
export type BlokSurat =
  | { tipe: "paragraf"; teks: string }
  | { tipe: "tabel"; baris: [string, string][] }
  | { tipe: "daftar"; field: string; gaya?: "angka" | "huruf" }
  | { tipe: "tabelBaris"; field: string; kolom: string[]; bantuan?: string };

export interface TemplateSurat {
  id: string;
  nama: string;
  kategori: "Keterangan Warga" | "Keterangan Tanah & Waris" | "Surat Dinas";
  kodeKlasifikasi: string;
  ikon: string;
  deskripsi: string;
  /** Siapa yang lazim menandatangani; tetap bisa diganti di form. */
  penandatangan: "Kepala Desa" | "Sekretaris Desa";
  /** Boleh diajukan warga lewat portal, atau khusus perangkat desa. */
  untukWarga: boolean;
  fields: FieldSurat[];
  blok: BlokSurat[];
}

const f = (kunci: string, label: string, extra: Partial<FieldSurat> = {}): FieldSurat => ({
  kunci, label, wajib: true, ...extra,
});

/** Biodata pemohon yang dipakai berulang. */
const BIODATA: FieldSurat[] = [
  f("nama", "Nama Lengkap"),
  f("nik", "NIK", { placeholder: "16 digit", bantuan: "Boleh dikosongkan bila belum ada." , wajib: false}),
  f("tempatLahir", "Tempat Lahir"),
  f("tanggalLahir", "Tanggal Lahir", { tipe: "tanggal" }),
  f("jenisKelamin", "Jenis Kelamin", { tipe: "pilihan", pilihan: ["Laki-laki", "Perempuan"], wajib: false }),
  f("agama", "Agama", { wajib: false }),
  f("pekerjaan", "Pekerjaan"),
  f("alamat", "Alamat", { tipe: "textarea", placeholder: "Kp. …, RT …/RW …, Desa Kasomalang Kulon, Kecamatan Kasomalang, Kabupaten Subang" }),
];

const TABEL_BIODATA: BlokSurat = {
  tipe: "tabel",
  baris: [
    ["Nama", "{nama}"],
    ["NIK", "{nik}"],
    ["Tempat, Tanggal Lahir", "{tempatLahir}, {tanggalLahir}"],
    ["Jenis Kelamin", "{jenisKelamin}"],
    ["Agama", "{agama}"],
    ["Pekerjaan", "{pekerjaan}"],
    ["Alamat", "{alamat}"],
  ],
};

const PEMBUKA_KEPALA: BlokSurat = {
  tipe: "paragraf",
  teks: "Yang bertanda tangan di bawah ini, Kepala Desa Kasomalang Kulon, Kecamatan Kasomalang, Kabupaten Subang, dengan ini menerangkan bahwa:",
};
const PEMBUKA_SEKDES: BlokSurat = {
  tipe: "paragraf",
  teks: "Yang bertanda tangan di bawah ini, Sekretaris Desa Kasomalang Kulon, Kecamatan Kasomalang, Kabupaten Subang, dengan ini menerangkan bahwa:",
};
const PENUTUP_UMUM: BlokSurat = {
  tipe: "paragraf",
  teks: "Demikian surat keterangan ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.",
};

export const TEMPLATE_SURAT: TemplateSurat[] = [
  {
    id: "domisili",
    nama: "Surat Keterangan Domisili",
    kategori: "Keterangan Warga",
    kodeKlasifikasi: "140",
    ikon: "🏠",
    deskripsi: "Keterangan tempat tinggal warga, termasuk yang alamat KTP-nya berbeda dengan domisili saat ini.",
    penandatangan: "Kepala Desa",
    untukWarga: true,
    fields: [
      ...BIODATA,
      f("alamatDomisili", "Alamat Domisili Saat Ini", { tipe: "textarea", placeholder: "RT …/RW …, Desa Kasomalang Kulon, Kecamatan Kasomalang, Kabupaten Subang" }),
      f("keperluan", "Keperluan", { placeholder: "mis. persyaratan masuk sekolah / identitas / kelengkapan dokumen" }),
      f("berlakuSampai", "Berlaku Sampai", { tipe: "tanggal", wajib: false }),
    ],
    blok: [
      PEMBUKA_KEPALA,
      TABEL_BIODATA,
      { tipe: "paragraf", teks: "Berdasarkan keterangan Ketua RT/RW setempat, orang tersebut di atas benar saat ini berdomisili di {alamatDomisili}." },
      { tipe: "paragraf", teks: "Surat keterangan ini diberikan untuk keperluan: {keperluan}." },
      PENUTUP_UMUM,
    ],
  },
  {
    id: "domisili-lembaga",
    nama: "Surat Keterangan Domisili Lembaga/Kelompok",
    kategori: "Keterangan Warga",
    kodeKlasifikasi: "141",
    ikon: "🏫",
    deskripsi: "Keterangan domisili lembaga, kelompok, atau perusahaan di wilayah desa.",
    penandatangan: "Kepala Desa",
    untukWarga: true,
    fields: [
      f("jenisLembaga", "Jenis", { tipe: "pilihan", pilihan: ["Lembaga", "Kelompok", "Perusahaan"] }),
      f("namaLembaga", "Nama Lembaga/Kelompok/Perusahaan"),
      f("namaKetua", "Nama Ketua/Penanggung Jawab"),
      f("nikKetua", "NIK Ketua", { wajib: false }),
      f("alamatLembaga", "Alamat", { tipe: "textarea" }),
      f("keperluan", "Keperluan", { placeholder: "mis. kelengkapan dokumen" }),
    ],
    blok: [
      PEMBUKA_KEPALA,
      { tipe: "tabel", baris: [["Nama {jenisLembaga}", "{namaLembaga}"], ["Nama Ketua", "{namaKetua}"], ["NIK Ketua", "{nikKetua}"], ["Alamat", "{alamatLembaga}"]] },
      { tipe: "paragraf", teks: "Berdasarkan keterangan Ketua RT/RW setempat, {namaLembaga} tersebut benar saat ini berdomisili/berkedudukan di alamat tersebut di atas, wilayah Desa Kasomalang Kulon, Kecamatan Kasomalang, Kabupaten Subang." },
      { tipe: "paragraf", teks: "Keterangan ini diberikan untuk keperluan: {keperluan}." },
      PENUTUP_UMUM,
    ],
  },
  {
    id: "usaha",
    nama: "Surat Keterangan Usaha",
    kategori: "Keterangan Warga",
    kodeKlasifikasi: "517",
    ikon: "🛍️",
    deskripsi: "Keterangan kepemilikan usaha warga (SKU), lazim untuk pengajuan kredit/bantuan.",
    penandatangan: "Sekretaris Desa",
    untukWarga: true,
    fields: [
      ...BIODATA,
      f("jenisUsaha", "Jenis Usaha", { placeholder: "mis. warung kelontong / jual beli buah-buahan" }),
      f("tempatUsaha", "Tempat Usaha", { tipe: "textarea" }),
      f("sejakTahun", "Berdiri Sejak Tahun", { wajib: false }),
      f("keperluan", "Keperluan", { wajib: false, placeholder: "mis. pengajuan KUR" }),
    ],
    blok: [
      PEMBUKA_SEKDES,
      TABEL_BIODATA,
      { tipe: "paragraf", teks: "Menurut pengakuannya dan sepengetahuan kami, orang tersebut benar mempunyai usaha {jenisUsaha} yang bertempat di {tempatUsaha}." },
      { tipe: "paragraf", teks: "Demikian surat keterangan ini kami berikan untuk dipergunakan sebagaimana mestinya." },
    ],
  },
  {
    id: "sktm",
    nama: "Surat Keterangan Tidak Mampu (SKTM)",
    kategori: "Keterangan Warga",
    kodeKlasifikasi: "460",
    ikon: "🤲",
    deskripsi: "Keterangan keluarga kurang mampu untuk keringanan biaya pendidikan, kesehatan, dan bantuan.",
    penandatangan: "Kepala Desa",
    untukWarga: true,
    fields: [
      ...BIODATA,
      f("jumlahTanggungan", "Jumlah Tanggungan", { tipe: "angka", wajib: false }),
      f("penghasilan", "Penghasilan Rata-rata per Bulan", { wajib: false, placeholder: "mis. Rp1.000.000" }),
      f("keperluan", "Keperluan", { placeholder: "mis. keringanan biaya pendidikan anak / PBI JKN" }),
    ],
    blok: [
      PEMBUKA_KEPALA,
      TABEL_BIODATA,
      { tipe: "paragraf", teks: "Berdasarkan data dan pengamatan kami, yang bersangkutan tergolong keluarga kurang mampu/tidak mampu." },
      { tipe: "paragraf", teks: "Surat keterangan ini dibuat untuk keperluan: {keperluan}." },
      PENUTUP_UMUM,
    ],
  },
  {
    id: "belum-menikah",
    nama: "Surat Keterangan Belum Menikah",
    kategori: "Keterangan Warga",
    kodeKlasifikasi: "460.2",
    ikon: "💍",
    deskripsi: "Keterangan status belum pernah menikah berdasarkan data KTP/KK.",
    penandatangan: "Sekretaris Desa",
    untukWarga: true,
    fields: [...BIODATA, f("keperluan", "Keperluan", { wajib: false })],
    blok: [
      PEMBUKA_KEPALA,
      TABEL_BIODATA,
      { tipe: "paragraf", teks: "Orang tersebut adalah warga Desa Kasomalang Kulon, dan berdasarkan data yang tertera pada KTP/Kartu Keluarga, sampai saat ini yang bersangkutan benar-benar belum pernah menikah." },
      { tipe: "paragraf", teks: "Demikian surat keterangan ini kami buat agar yang berkepentingan menjadi tahu dan untuk dipergunakan sebagaimana mestinya." },
    ],
  },
  {
    id: "duda-janda",
    nama: "Surat Keterangan Duda/Janda",
    kategori: "Keterangan Warga",
    kodeKlasifikasi: "474",
    ikon: "🕊️",
    deskripsi: "Keterangan status duda/janda karena pasangan meninggal dunia atau bercerai.",
    penandatangan: "Kepala Desa",
    untukWarga: true,
    fields: [
      ...BIODATA,
      f("status", "Status", { tipe: "pilihan", pilihan: ["Duda", "Janda"] }),
      f("sebab", "Sebab", { tipe: "pilihan", pilihan: ["Pasangan meninggal dunia", "Bercerai"] }),
      f("namaPasangan", "Nama Mantan Pasangan"),
      f("sejakTanggal", "Sejak Tanggal", { tipe: "tanggal", wajib: false }),
      f("keperluan", "Keperluan", { wajib: false }),
    ],
    blok: [
      PEMBUKA_KEPALA,
      TABEL_BIODATA,
      { tipe: "paragraf", teks: "Orang tersebut adalah warga Desa Kasomalang Kulon dan benar berstatus {status}, karena {sebab} dari pasangan yang bernama {namaPasangan}, dan sampai saat ini belum menikah lagi." },
      PENUTUP_UMUM,
    ],
  },
  {
    id: "ghaib",
    nama: "Surat Keterangan Ghaib",
    kategori: "Keterangan Warga",
    kodeKlasifikasi: "474.2",
    ikon: "❓",
    deskripsi: "Keterangan pasangan pergi meninggalkan keluarga tanpa kabar dan tidak diketahui alamatnya.",
    penandatangan: "Sekretaris Desa",
    untukWarga: true,
    fields: [
      f("nama", "Nama Pemohon (yang ditinggalkan)"),
      f("umur", "Umur Pemohon", { tipe: "angka" }),
      f("agama", "Agama Pemohon", { wajib: false }),
      f("pekerjaan", "Pekerjaan Pemohon"),
      f("alamat", "Alamat Pemohon", { tipe: "textarea" }),
      f("hubungan", "Hubungan dengan yang Pergi", { tipe: "pilihan", pilihan: ["Istri", "Suami"] }),
      f("namaPasangan", "Nama Pasangan yang Pergi"),
      f("umurPasangan", "Umur Pasangan", { tipe: "angka", wajib: false }),
      f("pekerjaanPasangan", "Pekerjaan Pasangan", { wajib: false }),
      f("alamatPasangan", "Alamat Terakhir Pasangan", { tipe: "textarea" }),
      f("lamaPergi", "Lama Pergi", { placeholder: "mis. kurang lebih 5 tahun" }),
      f("keperluan", "Keperluan", { wajib: false }),
    ],
    blok: [
      PEMBUKA_KEPALA,
      { tipe: "tabel", baris: [["Nama", "{nama}"], ["Umur", "{umur} tahun"], ["Agama", "{agama}"], ["Pekerjaan", "{pekerjaan}"], ["Alamat", "{alamat}"]] },
      { tipe: "paragraf", teks: "Adalah {hubungan} dari:" },
      { tipe: "tabel", baris: [["Nama", "{namaPasangan}"], ["Umur", "{umurPasangan} tahun"], ["Pekerjaan", "{pekerjaanPasangan}"], ["Alamat", "{alamatPasangan}"]] },
      { tipe: "paragraf", teks: "Yang bersangkutan telah pergi meninggalkan keluarga tanpa izin dari Pemerintah Desa Kasomalang Kulon dan keluarganya selama {lamaPergi} hingga sekarang tidak pernah pulang, tidak ada kabar beritanya, dan tidak diketahui alamatnya dengan jelas di wilayah Republik Indonesia." },
      PENUTUP_UMUM,
    ],
  },
  {
    id: "ijin-orang-tua",
    nama: "Surat Keterangan Izin Orang Tua/Keluarga",
    kategori: "Keterangan Warga",
    kodeKlasifikasi: "141",
    ikon: "✈️",
    deskripsi: "Izin orang tua/keluarga, lazim untuk anak bekerja ke luar negeri (TKI).",
    penandatangan: "Sekretaris Desa",
    untukWarga: true,
    fields: [
      f("nama", "Nama Pemberi Izin (Orang Tua)"),
      f("nik", "NIK Pemberi Izin", { wajib: false }),
      f("tempatLahir", "Tempat Lahir Pemberi Izin"),
      f("tanggalLahir", "Tanggal Lahir Pemberi Izin", { tipe: "tanggal" }),
      f("pekerjaan", "Pekerjaan Pemberi Izin"),
      f("alamat", "Alamat Pemberi Izin", { tipe: "textarea" }),
      f("hubunganAnak", "Hubungan dengan yang Diberi Izin", { placeholder: "mis. anak kandung" }),
      f("namaAnak", "Nama yang Diberi Izin"),
      f("nikAnak", "NIK yang Diberi Izin", { wajib: false }),
      f("tempatLahirAnak", "Tempat Lahir yang Diberi Izin"),
      f("tanggalLahirAnak", "Tanggal Lahir yang Diberi Izin", { tipe: "tanggal" }),
      f("pekerjaanAnak", "Pekerjaan yang Diberi Izin", { wajib: false }),
      f("alamatAnak", "Alamat yang Diberi Izin", { tipe: "textarea" }),
      f("tujuanIzin", "Tujuan Izin", { placeholder: "mis. bekerja ke luar negeri di negara Jepang sebagai Tenaga Kerja Indonesia" }),
    ],
    blok: [
      { tipe: "paragraf", teks: "Yang bertanda tangan di bawah ini:" },
      { tipe: "tabel", baris: [["NIK", "{nik}"], ["Nama Lengkap", "{nama}"], ["Tempat, Tanggal Lahir", "{tempatLahir}, {tanggalLahir}"], ["Pekerjaan", "{pekerjaan}"], ["Alamat", "{alamat}"]] },
      { tipe: "paragraf", teks: "Dengan ini memberikan izin kepada {hubunganAnak} saya yang bernama:" },
      { tipe: "tabel", baris: [["NIK", "{nikAnak}"], ["Nama Lengkap", "{namaAnak}"], ["Tempat, Tanggal Lahir", "{tempatLahirAnak}, {tanggalLahirAnak}"], ["Pekerjaan", "{pekerjaanAnak}"], ["Alamat", "{alamatAnak}"]] },
      { tipe: "paragraf", teks: "Untuk {tujuanIzin}, dengan masa kontrak/ketentuan sesuai peraturan yang berlaku." },
      { tipe: "paragraf", teks: "Demikian surat izin ini saya buat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya." },
    ],
  },
  {
    id: "beda-nama",
    nama: "Surat Keterangan Beda Nama/Data",
    kategori: "Keterangan Warga",
    kodeKlasifikasi: "474",
    ikon: "🪪",
    deskripsi: "Keterangan perbedaan nama/tanggal lahir antar dokumen (KK, KTP, ijazah, buku nikah) adalah orang yang sama.",
    penandatangan: "Kepala Desa",
    untukWarga: true,
    fields: [
      f("dokumen1", "Dokumen Pertama", { placeholder: "mis. Kartu Keluarga (KK) / Ijazah" }),
      f("nik1", "NIK pada Dokumen Pertama", { wajib: false }),
      f("nama1", "Nama pada Dokumen Pertama"),
      f("tempatLahir1", "Tempat Lahir (Dokumen Pertama)"),
      f("tanggalLahir1", "Tanggal Lahir (Dokumen Pertama)", { tipe: "tanggal" }),
      f("alamat1", "Alamat (Dokumen Pertama)", { tipe: "textarea" }),
      f("dokumen2", "Dokumen Kedua", { placeholder: "mis. KTP / Buku Nikah & KK" }),
      f("nik2", "NIK pada Dokumen Kedua", { wajib: false }),
      f("nama2", "Nama pada Dokumen Kedua"),
      f("tempatLahir2", "Tempat Lahir (Dokumen Kedua)"),
      f("tanggalLahir2", "Tanggal Lahir (Dokumen Kedua)", { tipe: "tanggal" }),
      f("alamat2", "Alamat (Dokumen Kedua)", { tipe: "textarea" }),
      f("uraianPerbedaan", "Uraian Perbedaan", { tipe: "textarea", placeholder: "mis. nama tertulis … pada ijazah, sedangkan pada buku nikah tertulis …" }),
      f("keperluan", "Keperluan", { wajib: false }),
    ],
    blok: [
      PEMBUKA_KEPALA,
      { tipe: "paragraf", teks: "Keterangan data dari {dokumen1}:" },
      { tipe: "tabel", baris: [["NIK", "{nik1}"], ["Nama", "{nama1}"], ["Tempat, Tanggal Lahir", "{tempatLahir1}, {tanggalLahir1}"], ["Alamat", "{alamat1}"]] },
      { tipe: "paragraf", teks: "Keterangan data dari {dokumen2}:" },
      { tipe: "tabel", baris: [["NIK", "{nik2}"], ["Nama", "{nama2}"], ["Tempat, Tanggal Lahir", "{tempatLahir2}, {tanggalLahir2}"], ["Alamat", "{alamat2}"]] },
      { tipe: "paragraf", teks: "Bahwa benar terdapat perbedaan data: {uraianPerbedaan}. Perbedaan tersebut adalah orang yang sama, yaitu warga Desa Kasomalang Kulon." },
      PENUTUP_UMUM,
    ],
  },
  {
    id: "kehilangan",
    nama: "Surat Keterangan Kehilangan",
    kategori: "Keterangan Warga",
    kodeKlasifikasi: "141",
    ikon: "🔍",
    deskripsi: "Keterangan kehilangan dokumen/barang berdasarkan pengakuan pelapor.",
    penandatangan: "Kepala Desa",
    untukWarga: true,
    fields: [
      ...BIODATA,
      f("statusPerkawinan", "Status Perkawinan", { tipe: "pilihan", pilihan: ["Belum Kawin", "Kawin", "Cerai Hidup", "Cerai Mati"], wajib: false }),
      f("barangHilang", "Dokumen/Barang yang Hilang", { placeholder: "mis. Surat Kematian / KTP / KK" }),
      f("tanggalHilang", "Hari/Tanggal Kehilangan"),
      f("tempatHilang", "Tempat Kehilangan"),
      f("keperluan", "Keperluan", { placeholder: "mis. syarat membuat akta kematian" }),
    ],
    blok: [
      PEMBUKA_KEPALA,
      TABEL_BIODATA,
      { tipe: "paragraf", teks: "Adalah benar penduduk Desa Kasomalang Kulon, dan berdasarkan pengakuannya telah kehilangan: {barangHilang}, pada {tanggalHilang}, bertempat di {tempatHilang}." },
      { tipe: "paragraf", teks: "Surat keterangan ini dibuat untuk digunakan sebagai {keperluan}." },
      PENUTUP_UMUM,
    ],
  },
  {
    id: "kematian",
    nama: "Surat Keterangan Kematian",
    kategori: "Keterangan Warga",
    kodeKlasifikasi: "474",
    ikon: "🕯️",
    deskripsi: "Keterangan kematian warga berdasarkan laporan keluarga, untuk pengantar akta kematian.",
    penandatangan: "Kepala Desa",
    untukWarga: true,
    fields: [
      f("nama", "Nama Almarhum/Almarhumah"),
      f("nik", "NIK Almarhum/Almarhumah", { wajib: false }),
      f("tempatLahir", "Tempat Lahir"),
      f("tanggalLahir", "Tanggal Lahir", { tipe: "tanggal" }),
      f("jenisKelamin", "Jenis Kelamin", { tipe: "pilihan", pilihan: ["Laki-laki", "Perempuan"] }),
      f("agama", "Agama", { wajib: false }),
      f("pekerjaan", "Pekerjaan", { wajib: false }),
      f("alamat", "Alamat Terakhir", { tipe: "textarea" }),
      f("hariMeninggal", "Hari Meninggal"),
      f("tanggalMeninggal", "Tanggal Meninggal", { tipe: "tanggal" }),
      f("jamMeninggal", "Jam Meninggal", { wajib: false }),
      f("tempatMeninggal", "Bertempat di", { placeholder: "mis. rumah duka RT …/RW …" }),
      f("sebabMeninggal", "Sebab Meninggal", { wajib: false }),
      f("namaPelapor", "Nama Pelapor"),
      f("nikPelapor", "NIK Pelapor", { wajib: false }),
      f("hubunganPelapor", "Hubungan Pelapor dengan yang Meninggal", { placeholder: "mis. istri / ayah kandung / anak" }),
      f("keperluan", "Keperluan", { wajib: false, placeholder: "mis. pengantar pembuatan akta kematian" }),
    ],
    blok: [
      PEMBUKA_KEPALA,
      TABEL_BIODATA,
      { tipe: "paragraf", teks: "Telah meninggal dunia pada hari {hariMeninggal}, tanggal {tanggalMeninggal}, bertempat di {tempatMeninggal}." },
      { tipe: "paragraf", teks: "Surat keterangan ini dibuat berdasarkan keterangan pelapor bernama {namaPelapor}, yang hubungan dengan yang meninggal adalah {hubunganPelapor}." },
      PENUTUP_UMUM,
    ],
  },
  {
    id: "keterangan-umum",
    nama: "Surat Keterangan Umum",
    kategori: "Keterangan Warga",
    kodeKlasifikasi: "141",
    ikon: "📄",
    deskripsi: "Template serbaguna untuk keterangan/pernyataan lain yang belum ada jenisnya (mis. tidak memiliki rekening listrik, bekerja di luar negeri).",
    penandatangan: "Sekretaris Desa",
    untukWarga: true,
    fields: [
      f("judulKhusus", "Judul Surat", { placeholder: "mis. Surat Pernyataan Tidak Memiliki Rekening Listrik" }),
      ...BIODATA,
      f("isiKeterangan", "Isi Keterangan/Pernyataan", { tipe: "textarea", bantuan: "Tulis keterangan inti dengan bahasa resmi. Satu paragraf per baris kosong." }),
      f("keperluan", "Keperluan", { wajib: false }),
    ],
    blok: [
      PEMBUKA_SEKDES,
      TABEL_BIODATA,
      { tipe: "paragraf", teks: "{isiKeterangan}" },
      PENUTUP_UMUM,
    ],
  },
  {
    id: "beda-luas",
    nama: "Surat Keterangan Beda Luas Tanah",
    kategori: "Keterangan Tanah & Waris",
    kodeKlasifikasi: "141",
    ikon: "📐",
    deskripsi: "Keterangan perbedaan luas antara sertifikat dan SPPT, pemiliknya orang yang sama.",
    penandatangan: "Sekretaris Desa",
    untukWarga: true,
    fields: [
      f("nomorSertifikat", "Nomor Sertifikat"),
      f("namaPemilik", "Nama Pemilik"),
      f("luasSertifikat", "Luas pada Sertifikat", { placeholder: "mis. 173 m²" }),
      f("tempatLahir", "Tempat Lahir Pemilik"),
      f("tanggalLahir", "Tanggal Lahir Pemilik", { tipe: "tanggal" }),
      f("pekerjaan", "Pekerjaan Pemilik", { wajib: false }),
      f("alamat", "Alamat Pemilik", { tipe: "textarea" }),
      f("nomorSppt", "Nomor SPPT/NOP"),
      f("luasSppt", "Luas pada SPPT", { placeholder: "mis. 179 m²" }),
      f("lokasiTanah", "Lokasi Tanah", { tipe: "textarea", wajib: false }),
    ],
    blok: [
      PEMBUKA_SEKDES,
      { tipe: "paragraf", teks: "Luas yang tertera di sertifikat:" },
      { tipe: "tabel", baris: [["Nomor Sertifikat", "{nomorSertifikat}"], ["Nama Pemilik", "{namaPemilik}"], ["Luas", "{luasSertifikat}"], ["Tempat, Tanggal Lahir", "{tempatLahir}, {tanggalLahir}"], ["Pekerjaan", "{pekerjaan}"], ["Alamat", "{alamat}"]] },
      { tipe: "paragraf", teks: "Dan luas yang tertera di SPPT:" },
      { tipe: "tabel", baris: [["Nomor SPPT/NOP", "{nomorSppt}"], ["Nama Pemilik", "{namaPemilik}"], ["Luas", "{luasSppt}"], ["Alamat", "{alamat}"]] },
      { tipe: "paragraf", teks: "Orang tersebut adalah warga Desa Kasomalang Kulon, dan benar terdapat perbedaan luas antara sertifikat dan SPPT, adapun pemilik tanah tersebut adalah orang yang sama." },
      { tipe: "paragraf", teks: "Demikian surat keterangan ini kami buat dengan sebenarnya agar yang berkepentingan menjadi tahu dan untuk dipergunakan sebagaimana mestinya." },
    ],
  },
  {
    id: "keterangan-tanah",
    nama: "Surat Keterangan Tanah",
    kategori: "Keterangan Tanah & Waris",
    kodeKlasifikasi: "593",
    ikon: "🌾",
    deskripsi: "Keterangan pemilik/pemanfaat sebidang tanah beserta batas-batas dan taksiran harga.",
    penandatangan: "Kepala Desa",
    untukWarga: true,
    fields: [
      f("nama", "Nama Pemilik/Pemanfaat"),
      f("nik", "NIK", { wajib: false }),
      f("tempatLahir", "Tempat Lahir"),
      f("tanggalLahir", "Tanggal Lahir", { tipe: "tanggal" }),
      f("alamat", "Alamat", { tipe: "textarea" }),
      f("statusTanah", "Status", { tipe: "pilihan", pilihan: ["Pemilik", "Pemanfaat"] }),
      f("luasTanah", "Luas Tanah", { placeholder: "mis. 126 m²" }),
      f("luasBangunan", "Luas Bangunan", { wajib: false, placeholder: "mis. 48 m²" }),
      f("lokasiTanah", "Lokasi Tanah", { tipe: "textarea", placeholder: "Kp. …, RT …/RW …, Desa Kasomalang Kulon" }),
      f("nop", "SPPT/NOP", { wajib: false }),
      f("batasUtara", "Batas Sebelah Utara"),
      f("batasTimur", "Batas Sebelah Timur"),
      f("batasSelatan", "Batas Sebelah Selatan"),
      f("batasBarat", "Batas Sebelah Barat"),
      f("hargaBangunan", "Harga Taksiran Bangunan", { wajib: false, placeholder: "mis. Rp100.000.000" }),
      f("hargaTanah", "Harga Taksiran Tanah", { wajib: false, placeholder: "mis. Rp50.000.000" }),
    ],
    blok: [
      { tipe: "paragraf", teks: "Yang bertanda tangan di bawah ini, Kepala Desa Kasomalang Kulon, menerangkan dengan sebenarnya bahwa:" },
      { tipe: "tabel", baris: [["Nama", "{nama}"], ["NIK", "{nik}"], ["Tempat, Tanggal Lahir", "{tempatLahir}, {tanggalLahir}"], ["Alamat", "{alamat}"]] },
      { tipe: "paragraf", teks: "Berdasarkan keterangan dan sepengetahuan kami, nama tersebut di atas benar sebagai {statusTanah} sebidang tanah seluas {luasTanah} yang terletak di {lokasiTanah}, dengan SPPT/NOP {nop}." },
      { tipe: "paragraf", teks: "Dengan batas-batas kepemilikan sebagai berikut:" },
      { tipe: "tabel", baris: [["Sebelah Utara", "{batasUtara}"], ["Sebelah Timur", "{batasTimur}"], ["Sebelah Selatan", "{batasSelatan}"], ["Sebelah Barat", "{batasBarat}"]] },
      { tipe: "paragraf", teks: "Harga taksiran: bangunan {hargaBangunan}, tanah {hargaTanah}." },
      { tipe: "paragraf", teks: "Demikian surat keterangan ini dibuat dengan sebenarnya dan apabila di kemudian hari ternyata keterangan ini tidak benar, maka segala akibat yang timbul menjadi tanggung jawab yang bersangkutan." },
    ],
  },
  {
    id: "ahli-waris",
    nama: "Surat Keterangan Ahli Waris",
    kategori: "Keterangan Tanah & Waris",
    kodeKlasifikasi: "141",
    ikon: "👨‍👩‍👧‍👦",
    deskripsi: "Susunan ahli waris yang sah dari almarhum/almarhumah beserta saksi-saksi.",
    penandatangan: "Kepala Desa",
    untukWarga: true,
    fields: [
      f("namaAlmarhum", "Nama Almarhum/Almarhumah"),
      f("hariMeninggal", "Hari Meninggal"),
      f("tanggalMeninggal", "Tanggal Meninggal", { tipe: "tanggal" }),
      f("tempatMeninggal", "Tempat Meninggal", { placeholder: "mis. di rumah" }),
      f("namaPasangan", "Nama Suami/Istri yang Masih Hidup", { wajib: false }),
      f("jumlahAnak", "Jumlah Anak", { tipe: "angka", wajib: false }),
      f("daftarAhliWaris", "Daftar Ahli Waris", { tipe: "textarea", bantuan: "Satu orang per baris, format: Nama | Hubungan Keluarga. Contoh: Siti Aminah | Istri" }),
      f("saksi1", "Saksi 1 (Nama dan Jabatan)", { placeholder: "mis. …, Ketua RT 03/RW 04" }),
      f("saksi2", "Saksi 2 (Nama dan Jabatan)", { placeholder: "mis. …, Ketua RW 04" }),
      f("keperluan", "Keperluan", { placeholder: "mis. kelengkapan dokumen" }),
    ],
    blok: [
      { tipe: "paragraf", teks: "Yang bertanda tangan di bawah ini, Kepala Desa Kasomalang Kulon, dengan ini menerangkan bahwa almarhum/almarhumah {namaAlmarhum} telah meninggal dunia pada hari {hariMeninggal}, tanggal {tanggalMeninggal}, bertempat {tempatMeninggal}. Semasa hidupnya, almarhum/almarhumah menikah sah dengan {namaPasangan} dan dari perkawinan tersebut dilahirkan {jumlahAnak} orang anak." },
      { tipe: "paragraf", teks: "Dengan demikian, susunan ahli waris adalah sebagai berikut:" },
      { tipe: "tabelBaris", field: "daftarAhliWaris", kolom: ["Nama", "Hubungan Keluarga", "Tanda Tangan"] },
      { tipe: "paragraf", teks: "Orang-orang tersebut merupakan ahli waris yang sah dari almarhum/almarhumah {namaAlmarhum}." },
      { tipe: "paragraf", teks: "Saksi-saksi yang mengetahui keterangan tersebut adalah: (1) {saksi1}; (2) {saksi2}." },
      { tipe: "paragraf", teks: "Surat keterangan ini dibuat untuk keperluan: {keperluan}." },
      { tipe: "paragraf", teks: "Demikian surat ini kami buat dengan sebenarnya agar yang bersangkutan menjadi tahu adanya." },
    ],
  },
  {
    id: "pengumuman",
    nama: "Pengumuman",
    kategori: "Surat Dinas",
    kodeKlasifikasi: "140",
    ikon: "📣",
    deskripsi: "Pengumuman resmi pemerintah desa kepada warga.",
    penandatangan: "Kepala Desa",
    untukWarga: false,
    fields: [
      f("tentang", "Tentang", { tipe: "textarea", placeholder: "Judul/hal pengumuman" }),
      f("isiPengumuman", "Isi Pengumuman", { tipe: "textarea", bantuan: "Satu paragraf per baris kosong." }),
    ],
    blok: [
      { tipe: "paragraf", teks: "TENTANG" },
      { tipe: "paragraf", teks: "{tentang}" },
      { tipe: "paragraf", teks: "{isiPengumuman}" },
      { tipe: "paragraf", teks: "Demikian pengumuman ini disampaikan untuk diketahui dan dilaksanakan sebagaimana mestinya." },
    ],
  },
  {
    id: "surat-perintah",
    nama: "Surat Perintah",
    kategori: "Surat Dinas",
    kodeKlasifikasi: "140",
    ikon: "📌",
    deskripsi: "Surat perintah kepala desa: menimbang, dasar, memberi perintah kepada, untuk.",
    penandatangan: "Kepala Desa",
    untukWarga: false,
    fields: [
      f("menimbang", "Menimbang", { tipe: "textarea", bantuan: "Satu butir per baris." }),
      f("dasar", "Dasar", { tipe: "textarea", bantuan: "Satu butir per baris." }),
      f("kepada", "Memberi Perintah Kepada", { tipe: "textarea", bantuan: "Satu nama/jabatan per baris." }),
      f("untuk", "Untuk", { tipe: "textarea", bantuan: "Satu tugas per baris." }),
    ],
    blok: [
      { tipe: "paragraf", teks: "Menimbang:" },
      { tipe: "daftar", field: "menimbang", gaya: "huruf" },
      { tipe: "paragraf", teks: "Dasar:" },
      { tipe: "daftar", field: "dasar" },
      { tipe: "paragraf", teks: "Memberi perintah kepada:" },
      { tipe: "daftar", field: "kepada" },
      { tipe: "paragraf", teks: "Untuk:" },
      { tipe: "daftar", field: "untuk" },
    ],
  },
  {
    id: "surat-tugas",
    nama: "Surat Tugas",
    kategori: "Surat Dinas",
    kodeKlasifikasi: "140",
    ikon: "🧭",
    deskripsi: "Penugasan perangkat desa/warga: dasar, memerintahkan kepada (nama & jabatan), untuk.",
    penandatangan: "Kepala Desa",
    untukWarga: false,
    fields: [
      f("dasar", "Dasar", { tipe: "textarea", bantuan: "Satu butir per baris." }),
      f("kepada", "Memerintahkan Kepada", { tipe: "textarea", bantuan: "Satu orang per baris, format: Nama — Jabatan." }),
      f("untuk", "Untuk", { tipe: "textarea", bantuan: "Satu tugas per baris." }),
      f("waktuTugas", "Waktu Pelaksanaan", { wajib: false, placeholder: "mis. 20–21 Desember 2026" }),
      f("tempatTugas", "Tempat Pelaksanaan", { wajib: false }),
    ],
    blok: [
      { tipe: "paragraf", teks: "Dasar:" },
      { tipe: "daftar", field: "dasar" },
      { tipe: "paragraf", teks: "MEMERINTAHKAN" },
      { tipe: "paragraf", teks: "Kepada:" },
      { tipe: "daftar", field: "kepada" },
      { tipe: "paragraf", teks: "Untuk:" },
      { tipe: "daftar", field: "untuk" },
      { tipe: "paragraf", teks: "Waktu pelaksanaan: {waktuTugas}, bertempat di {tempatTugas}." },
      { tipe: "paragraf", teks: "Demikian surat tugas ini dibuat untuk dilaksanakan dengan penuh tanggung jawab." },
    ],
  },
];

export const templateById = (id: string) => TEMPLATE_SURAT.find((t) => t.id === id);

/** Isi placeholder {kunci}; nilai kosong jadi garis titik-titik siap isi manual. */
export function isiPlaceholder(teks: string, nilai: Record<string, string>): string {
  return teks.replace(/\{(\w+)\}/g, (_, kunci: string) => {
    const v = (nilai[kunci] ?? "").trim();
    return v || "……………………";
  });
}

/** Judul surat tercetak; keterangan umum memakai judul khusus bila diisi. */
export function judulSurat(t: TemplateSurat, nilai: Record<string, string>): string {
  if (t.id === "keterangan-umum" && nilai.judulKhusus?.trim()) return nilai.judulKhusus.trim();
  return t.nama;
}
