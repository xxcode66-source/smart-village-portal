"use client";
import { useState } from "react";
import Link from "next/link";
import { Loading } from "@/components/ui";
import { usePublik, HalamanPublik, KepalaHalaman, KartuBerita, Kosong } from "@/components/publik";
import { tanggal } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
// Halaman berita khusus, tampilan umum portal berita: headline besar,
// filter kategori, pencarian, grid kartu, dan daftar "terbaru" di samping.
export default function BeritaPage() {
  const { konten } = usePublik();
  const [kategori, setKategori] = useState("Semua");
  const [cari, setCari] = useState("");
  const berita: any[] = konten?.berita ?? [];
  const daftarKategori = ["Semua", ...new Set(berita.map((b) => b.kategori))];
  const tampil = berita.filter((b) =>
    (kategori === "Semua" || b.kategori === kategori) &&
    (b.judul + b.ringkasan + b.kategori).toLowerCase().includes(cari.toLowerCase()));
  const headline = tampil[0];
  const sisanya = tampil.slice(1);

  return (
    <HalamanPublik profil={konten?.profil}>
      <KepalaHalaman
        eyebrow="Kabar Desa" ikon="📰" judul="Berita & Pengumuman"
        sub="Kabar resmi Desa Kasomalang Kulon: kegiatan, pengumuman, pembangunan, dan cerita warga."
      />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
        {/* Filter kategori + cari */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="tanpa-scrollbar flex gap-2 overflow-x-auto pb-1">
            {daftarKategori.map((k) => (
              <button key={k} onClick={() => setKategori(k)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold whitespace-nowrap transition active:scale-95 ${kategori === k ? "bg-teal-700 text-white shadow-sm" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-teal-50"}`}>
                {k}
              </button>
            ))}
          </div>
          <input className="input sm:ml-auto sm:max-w-64" placeholder="🔍 Cari berita…" value={cari} onChange={(e) => setCari(e.target.value)} />
        </div>

        {!konten && <Loading />}
        {konten && tampil.length === 0 && (
          <Kosong ikon="📰" judul="Tidak ada berita cocok" sub="Coba kategori atau kata kunci lain. Berita baru diterbitkan admin desa dari menu Konten Publik." />
        )}

        {headline && (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Headline + grid */}
            <div className="space-y-6 lg:col-span-2">
              <KartuBerita b={headline} besar />
              {sisanya.length > 0 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {sisanya.map((b, i) => <KartuBerita key={b.id} b={b} delay={i * 0.05} />)}
                </div>
              )}
            </div>
            {/* Samping: terbaru (PC) / bawah (HP) */}
            <aside className="h-fit rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm lg:sticky lg:top-32">
              <h2 className="flex items-center gap-2 font-extrabold text-emerald-950"><span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" /> Berita Terbaru</h2>
              <ol className="mt-4 space-y-4">
                {berita.slice(0, 5).map((b, i) => (
                  <li key={b.id} className="flex gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-sm font-extrabold text-white shadow">{i + 1}</span>
                    <span className="min-w-0">
                      <Link href={`/berita/${b.id}`} className="leading-snug font-bold text-emerald-950 hover:text-teal-700 hover:underline">{b.judul}</Link>
                      <span className="block text-xs text-slate-400">{b.kategori} · {tanggal(b.createdAt)}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <Link href="/agenda" className="btn mt-5 w-full !py-2.5">🗓️ Lihat Agenda Desa</Link>
            </aside>
          </div>
        )}
      </main>
    </HalamanPublik>
  );
}
