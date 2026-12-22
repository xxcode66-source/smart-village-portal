"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { Kartu } from "@/components/ui";
import { usePublik, HalamanPublik, KepalaHalaman, LAYANAN } from "@/components/publik";

/* eslint-disable @typescript-eslint/no-explicit-any */
const LANGKAH = [
  ["1️⃣", "Daftar / Masuk", "Daftar akun warga pakai NIK yang terdaftar di data desa, tunggu di-acc perangkat desa, lalu masuk Portal Warga dari HP atau laptop."],
  ["2️⃣", "Pilih Layanan", "Ajukan surat, upload bukti bayar PBB, jual produk, atau buat laporan — semua dari menu bawah di HP."],
  ["3️⃣", "Pantau Status", "Status pengajuan terlihat di Portal Warga, atau tanpa login pakai kode tiket + NIK di menu Cek Status."],
  ["4️⃣", "Selesai", "Nomor surat terbit, PBB jadi lunas, produk tampil di marketplace — tanpa bolak-balik ke kantor desa."],
] as const;

export default function LayananPage() {
  const { konten } = usePublik();
  const profil = konten?.profil;
  return (
    <HalamanPublik profil={profil}>
      <KepalaHalaman
        eyebrow="Pelayanan" ikon="✉️" judul="Layanan untuk Warga"
        sub="Semua layanan desa bisa diakses dari HP lewat Portal Warga. Belum punya akun? Daftar pakai NIK yang terdaftar di data desa — gratis."
      />
      <main className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:py-12">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LAYANAN.map(([ikon, judul, desc, href, label], i) => (
            <motion.article key={judul} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}
              className="kartu-3d flex h-full flex-col rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
              <span aria-hidden className="animasi-melayang flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-800 text-2xl shadow-lg" style={{ animationDelay: `${i * 0.3}s` }}>{ikon}</span>
              <h2 className="mt-3 text-lg font-extrabold text-emerald-950">{judul}</h2>
              <p className="mt-1 flex-1 text-sm leading-relaxed text-slate-500">{desc}</p>
              <Link href={href} className="btn mt-4 w-full !py-2.5">{label} →</Link>
            </motion.article>
          ))}
        </section>

        <section>
          <h2 className="text-2xl font-extrabold tracking-tight text-emerald-950">Cara Pakainya</h2>
          <p className="mt-1 text-sm text-slate-500">Empat langkah, semua dari HP.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LANGKAH.map(([ikon, judul, desc], i) => (
              <motion.div key={judul} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
                className="kartu-3d h-full rounded-3xl bg-gradient-to-br from-teal-700 to-emerald-900 p-5 text-white shadow-md">
                <p className="text-3xl" aria-hidden>{ikon}</p>
                <h3 className="mt-2 font-extrabold">{judul}</h3>
                <p className="mt-1 text-sm leading-relaxed text-teal-50">{desc}</p>
              </motion.div>
            ))}
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <Kartu>
            <h2 className="font-extrabold text-emerald-950">📄 Contoh Dokumen Desa</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              Mau lihat hasil akhir surat desa sebelum mengajukan? Ada contoh SK Domisili, Surat Keterangan Usaha,
              SKTM, dan lainnya yang bisa dicetak / disimpan PDF.
            </p>
            <Link href="/dokumen-contoh" className="btn mt-4">Lihat Contoh Dokumen →</Link>
          </Kartu>
          <Kartu>
            <h2 className="font-extrabold text-emerald-950">🏛️ Layanan Tatap Muka</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              Kantor desa tetap melayani langsung{profil?.jamLayanan ? <> pada <strong>{profil.jamLayanan}</strong></> : null}.
              {profil?.alamatKantor ? <> Alamat: {profil.alamatKantor}.</> : null}
              {profil?.telepon ? <> Telepon: {profil.telepon}.</> : null}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/login-warga" className="btn">Masuk Portal Warga</Link>
              <Link href="/daftar-warga" className="btn-ghost">Daftar Akun Warga</Link>
            </div>
          </Kartu>
        </section>
      </main>
    </HalamanPublik>
  );
}
