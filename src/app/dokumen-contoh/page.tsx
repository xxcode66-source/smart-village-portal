"use client";
import { useState } from "react";
import Link from "next/link";
import { NavPublik } from "@/components/ui";
import { tanggal, rupiah, NAMA_DESA, KECAMATAN, KABUPATEN } from "@/lib/format";

// Contoh dokumen bebas isi (permintaan Bos): lihat hasil akhirnya, siap cetak/PDF.
// Semua nama/NIK/nomor di sini FIKTIF untuk contoh tampilan.
const CONTOH = [
  {
    id: "domisili", label: "Surat Keterangan Domisili", nomor: "001/470/I/2026",
    isi: [
      "Yang bertanda tangan di bawah ini, Kepala Desa Kasomalang Kulon, Kecamatan Kasomalang, Kabupaten Subang, menerangkan bahwa:",
    ],
    tabel: [["Nama", "Budi Santoso (Contoh)"], ["NIK", "3200000000000001 (fiktif)"], ["Tempat/Tgl Lahir", "Subang, 12 Maret 1985"], ["Pekerjaan", "Petani"], ["Alamat", "Jl. Contoh No. 1, Dusun 1 RT 001/RW 001"]],
    penutup: "Benar yang bersangkutan adalah warga yang berdomisili di alamat tersebut di atas. Surat keterangan ini dibuat untuk keperluan persyaratan administrasi. Demikian surat ini dibuat untuk dipergunakan sebagaimana mestinya.",
  },
  {
    id: "usaha", label: "Surat Keterangan Usaha", nomor: "002/510/I/2026",
    isi: ["Yang bertanda tangan di bawah ini, Kepala Desa Kasomalang Kulon, menerangkan bahwa:"],
    tabel: [["Nama", "Rina Prasetyo (Contoh)"], ["NIK", "3200000000000005 (fiktif)"], ["Jenis Usaha", "Warung kelontong"], ["Alamat Usaha", "Jl. Contoh No. 8, Dusun 1 RT 002/RW 002"], ["Berdiri Sejak", "Tahun 2019"]],
    penutup: "Benar yang bersangkutan memiliki usaha sebagaimana tersebut di atas dan berdomisili di Desa Kasomalang Kulon. Surat keterangan ini dibuat untuk keperluan pengajuan kredit usaha rakyat.",
  },
  {
    id: "sktm", label: "Surat Keterangan Tidak Mampu (SKTM)", nomor: "003/460/I/2026",
    isi: ["Yang bertanda tangan di bawah ini, Kepala Desa Kasomalang Kulon, menerangkan bahwa:"],
    tabel: [["Nama", "Joko Prasetyo (Contoh)"], ["NIK", "3200000000000004 (fiktif)"], ["Pekerjaan", "Buruh tani"], ["Alamat", "Jl. Contoh No. 8, Dusun 1 RT 002/RW 002"], ["Jumlah Tanggungan", "3 orang"]],
    penutup: "Berdasarkan data dan pengamatan kami, yang bersangkutan tergolong keluarga kurang mampu. Surat keterangan ini dibuat untuk keperluan keringanan biaya pendidikan anak.",
  },
  {
    id: "kelahiran", label: "Surat Keterangan Kelahiran", nomor: "004/474/I/2026",
    isi: ["Yang bertanda tangan di bawah ini, Kepala Desa Kasomalang Kulon, menerangkan bahwa telah lahir seorang anak:"],
    tabel: [["Nama Anak", "Andi Santoso (Contoh)"], ["Tempat/Tgl Lahir", "Subang, 30 Januari 2012"], ["Jenis Kelamin", "Laki-laki"], ["Nama Ayah", "Budi Santoso"], ["Nama Ibu", "Sari Wulandari"], ["Alamat", "Jl. Contoh No. 1, Dusun 1 RT 001/RW 001"]],
    penutup: "Surat keterangan ini dibuat sebagai pengantar pembuatan Akta Kelahiran di Dinas Kependudukan dan Pencatatan Sipil Kabupaten Subang.",
  },
  {
    id: "berita-acara", label: "Berita Acara Musdes APBDes", nomor: "BA/01/2026",
    isi: [
      "Pada hari ini telah dilaksanakan Musyawarah Desa (Musdes) pembahasan APBDes tahun berjalan di Balai Desa Kasomalang Kulon, dihadiri perangkat desa, BPD, ketua RT/RW, dan perwakilan warga dari 3 dusun.",
      "Musyawarah menyepakati prioritas: pembangunan jalan lingkungan, perbaikan drainase, pemberdayaan UMKM melalui marketplace desa, serta transparansi pembayaran PBB lewat RT.",
    ],
    tabel: [["Pimpinan Musdes", "Kepala Desa (Contoh)"], ["Notulen", "Sekretaris Desa (Contoh)"], ["Jumlah Hadir", "48 orang (contoh)"], ["Hasil", "Disepakati bersama"]],
    penutup: "Demikian berita acara ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.",
  },
  {
    id: "tanda-terima-pbb", label: "Tanda Terima Pembayaran PBB", nomor: "PBB/2026/0001",
    isi: ["Telah diterima pembayaran Pajak Bumi dan Bangunan (PBB) melalui ketua RT setempat dan telah diverifikasi oleh Pemerintah Desa:"],
    tabel: [["NOP", "320000000100100010 (contoh)"], ["Nama Wajib Pajak", "Budi Santoso (Contoh)"], ["NIK Pembayar", "3200000000000001 (fiktif)"], ["Tahun Pajak", "2026"], ["Nominal", rupiah(150000)], ["Status", "LUNAS — diverifikasi desa"]],
    penutup: "Tanda terima ini adalah bukti sah pelunasan PBB tahun berjalan. Simpan sebagai arsip keluarga.",
  },
] as const;

export default function DokumenContoh() {
  const [pilih, setPilih] = useState<(typeof CONTOH)[number]>(CONTOH[0]);
  return (
    <div>
      <NavPublik />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="no-print">
          <Link href="/" className="text-sm font-bold text-teal-700 hover:underline">← Kembali ke Portal</Link>
          <h1 className="mt-3 text-2xl font-extrabold text-emerald-950">Contoh Dokumen Desa</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Contoh hasil akhir dokumen dengan isi bebas/fiktif — begini tampilan surat yang terbit dari sistem.
            Pilih jenis dokumen, lalu cetak atau simpan PDF untuk melihat hasilnya. Format persuratan resmi
            akan disesuaikan setelah file Excel/Word dari desa diterima.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {CONTOH.map((c) => (
              <button key={c.id} onClick={() => setPilih(c)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${pilih.id === c.id ? "bg-teal-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-teal-50"}`}>
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="card print-area mt-6 !p-8 sm:!p-10">
          <div className="border-b-4 border-double border-slate-800 pb-3 text-center">
            <p className="text-sm font-semibold tracking-wide uppercase">Pemerintah {KABUPATEN}</p>
            <p className="text-sm uppercase">{KECAMATAN}</p>
            <p className="text-xl font-extrabold uppercase">{NAMA_DESA}</p>
          </div>
          <h2 className="mt-6 text-center font-extrabold underline">{pilih.label.toUpperCase()}</h2>
          <p className="text-center text-sm">Nomor: {pilih.nomor}</p>
          <div className="mx-auto mt-6 max-w-2xl space-y-3 text-sm leading-relaxed">
            {pilih.isi.map((p, i) => <p key={i}>{p}</p>)}
            <table className="ml-2 sm:ml-6"><tbody>
              {pilih.tabel.map(([k, v]) => (
                <tr key={k}><td className="pr-4 align-top whitespace-nowrap">{k}</td><td className="align-top">: {v}</td></tr>
              ))}
            </tbody></table>
            <p>{pilih.penutup}</p>
          </div>
          <div className="mx-auto mt-10 max-w-2xl text-right text-sm">
            <p>{NAMA_DESA}, {tanggal(new Date())}</p>
            <p className="mt-1">Kepala Desa</p>
            <p className="mt-16 font-bold underline">( ______________________ )</p>
            <p className="text-xs text-slate-500">Tanda tangan basah &amp; stempel</p>
          </div>
          <p className="no-print mt-8 rounded-xl bg-amber-50 p-3 text-center text-xs text-amber-800">
            Dokumen contoh — nama, NIK, dan nomor fiktif. Bukan dokumen resmi.
          </p>
        </div>

        <div className="no-print mt-5 flex justify-center gap-2">
          <button className="btn" onClick={() => window.print()}>🖨️ Cetak / Simpan PDF</button>
          <Link href="/login-warga" className="btn-ghost">Ajukan Surat Asli via Portal Warga</Link>
        </div>
      </main>
    </div>
  );
}
