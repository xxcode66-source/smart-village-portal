"use client";
import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Loading } from "@/components/ui";
import { usePublik, HalamanPublik, KartuProduk, Kosong, PanelPesananDelivery } from "@/components/publik";
import { NAMA_DESA } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
// Marketplace ala Shopee: banner promo, pencarian menempel, chip kategori,
// urutkan harga, grid produk rapat (2 kolom HP, 5 kolom PC), harga oranye,
// tombol pesan WhatsApp langsung ke penjual.
const IKON_KATEGORI: Record<string, string> = {
  "Makanan & Minuman": "🍲", "Hasil Tani": "🌾", "Kerajinan": "🧺", "Jasa": "🛠️", "Lainnya": "📦",
};

export default function MarketplacePage() {
  const { konten } = usePublik();
  const [kategori, setKategori] = useState("Semua");
  const [cari, setCari] = useState("");
  const [urut, setUrut] = useState("terbaru");
  const produk: any[] = konten?.produk ?? [];
  const daftarKategori = ["Semua", ...new Set(produk.map((p) => p.kategori))];
  const tampil = produk
    .filter((p) =>
      (kategori === "Semua" || p.kategori === kategori) &&
      (p.namaProduk + p.namaPenjual + p.deskripsi + p.dusun).toLowerCase().includes(cari.toLowerCase()))
    .sort((a, b) =>
      urut === "termurah" ? a.harga - b.harga :
      urut === "termahal" ? b.harga - a.harga :
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <HalamanPublik profil={konten?.profil}>
      {/* Banner promo ala marketplace */}
      <section className="efek-kilau relative overflow-hidden bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 text-white">
        <div aria-hidden className="pola-grid absolute inset-0 opacity-20" />
        <div aria-hidden className="animasi-melayang absolute top-4 right-[6%] hidden text-6xl opacity-40 sm:block">🛍️</div>
        <div aria-hidden className="animasi-melayang-lambat absolute right-[20%] -bottom-4 hidden text-5xl opacity-30 lg:block">🌾</div>
        <div className="relative mx-auto max-w-7xl px-4 py-8 sm:py-12">
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-xs font-bold tracking-widest text-amber-100 uppercase">
            Ekonomi Warga · {NAMA_DESA}
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.07 }} className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
            🛍️ Marketplace Desa
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }} className="mt-2 max-w-2xl text-sm text-orange-50 sm:text-base">
            Belanja produk UMKM tetangga sendiri: hasil tani, makanan, kerajinan, dan jasa.
            Klik kartu produk untuk detailnya, lalu pilih: chat WhatsApp penjual, atau pesan + diantar driver desa — driver mengambil di toko dan mengantar ke rumah Anda.
          </motion.p>
          <div className="relative mt-5 max-w-xl">
            <input
              className="w-full rounded-2xl border-0 bg-white py-3.5 pr-4 pl-12 text-sm text-slate-800 shadow-lg outline-none placeholder:text-slate-400 focus:ring-4 focus:ring-orange-300/60"
              placeholder="Cari produk, penjual, atau dusun…"
              value={cari} onChange={(e) => setCari(e.target.value)}
              aria-label="Cari produk marketplace"
            />
            <span aria-hidden className="absolute top-1/2 left-4 -translate-y-1/2 text-lg">🔍</span>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
        {/* Kategori ala marketplace */}
        <div className="tanpa-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
          {daftarKategori.map((k) => (
            <button key={k} onClick={() => setKategori(k)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold whitespace-nowrap shadow-sm transition active:scale-95 ${kategori === k ? "bg-orange-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-orange-50"}`}>
              <span aria-hidden>{k === "Semua" ? "🏬" : IKON_KATEGORI[k] ?? "📦"}</span>{k}
            </button>
          ))}
        </div>

        <div className="mt-3 mb-5 flex flex-wrap items-center gap-3">
          <p className="text-sm text-slate-500">
            Menampilkan <strong className="text-emerald-950">{tampil.length}</strong> produk
            {kategori !== "Semua" ? <> kategori <strong>{kategori}</strong></> : null}
            {cari ? <> untuk “<strong>{cari}</strong>”</> : null}
          </p>
          <label className="ml-auto flex items-center gap-2 text-sm font-semibold text-slate-600">
            Urutkan
            <select className="input !w-auto !py-2" value={urut} onChange={(e) => setUrut(e.target.value)}>
              <option value="terbaru">Terbaru</option>
              <option value="termurah">Harga Termurah</option>
              <option value="termahal">Harga Termahal</option>
            </select>
          </label>
        </div>

        {!konten && <Loading />}
        {konten && tampil.length === 0 && (
          <Kosong ikon="🛍️" judul="Produk tidak ditemukan" sub="Coba kata kunci atau kategori lain. Warga yang mau berjualan: masuk Portal Warga → menu Toko." />
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {tampil.map((p, i) => <KartuProduk key={p.id} p={p} delay={(i % 10) * 0.04} />)}
        </div>

        <PanelPesananDelivery />

        {/* CTA jualan */}
        <section className="efek-kilau relative mt-12 overflow-hidden rounded-[2rem] bg-gradient-to-br from-teal-700 to-emerald-900 p-6 text-white shadow-xl sm:p-10">
          <div aria-hidden className="animasi-melayang absolute -top-4 right-8 text-7xl opacity-25">🏪</div>
          <h2 className="relative text-2xl font-extrabold">Punya produk UMKM? Jual di sini, gratis.</h2>
          <p className="relative mt-2 max-w-2xl text-teal-50">
            Masuk Portal Warga → menu <strong>Toko</strong> → isi nama produk, harga, foto, dan nomor WhatsApp.
            Setelah disetujui admin desa, produk Anda tampil di halaman ini.
          </p>
          <Link href="/login-warga" className="relative mt-6 inline-block rounded-xl bg-amber-500 px-5 py-3 text-sm font-extrabold text-white shadow transition hover:bg-amber-600 active:scale-95">
            Mulai Jualan →
          </Link>
        </section>
      </main>
    </HalamanPublik>
  );
}
