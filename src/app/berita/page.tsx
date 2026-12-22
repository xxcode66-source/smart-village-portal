"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { usePublik, HalamanPublik, KepalaHalaman, KartuBerita, Kosong } from "@/components/publik";
import { tanggal } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
// Halaman berita: headline besar, filter kategori + pencarian (sticky),
// hitungan hasil, grid kartu, dan daftar "terbaru" di samping yang tidak
// menduplikat headline.
export default function BeritaPage() {
  const { konten } = usePublik();
  const [kategori, setKategori] = useState("Semua");
  const [cari, setCari] = useState("");
  const berita: any[] = useMemo(() => konten?.berita ?? [], [konten]);
  const daftarKategori = useMemo(
    () => ["Semua", ...new Set(berita.map((b) => b.kategori).filter(Boolean))],
    [berita],
  );
  const tampil = berita.filter((b) =>
    (kategori === "Semua" || b.kategori === kategori) &&
    (b.judul + " " + (b.ringkasan ?? "") + " " + b.kategori).toLowerCase().includes(cari.trim().toLowerCase()));
  const headline = tampil[0];
  const sisanya = tampil.slice(1);
  const terbaruSamping = berita.filter((b) => b.id !== headline?.id).slice(0, 5);
  const adaFilter = kategori !== "Semua" || cari.trim() !== "";
  const reset = () => { setKategori("Semua"); setCari(""); };

  return (
    <HalamanPublik profil={konten?.profil}>
      <KepalaHalaman
        eyebrow="Kabar Desa" ikon="📰" judul="Berita & Pengumuman"
        sub="Kabar resmi Desa Kasomalang Kulon: kegiatan, pengumuman, pembangunan, dan cerita warga."
      />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
        {/* Filter kategori + cari: sticky supaya tetap terjangkau saat scroll di HP */}
        <div className="z-20 mb-5 rounded-3xl border border-slate-200/90 bg-white px-4 py-3 shadow-sm lg:sticky lg:top-[84px] lg:bg-white/95 lg:backdrop-blur">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="tanpa-scrollbar flex gap-2 overflow-x-auto pb-0.5" role="group" aria-label="Filter kategori berita">
              {daftarKategori.map((k) => (
                <button key={k} onClick={() => setKategori(k)} aria-pressed={kategori === k}
                  className={`min-h-11 shrink-0 rounded-full px-4 py-2 text-sm font-bold whitespace-nowrap transition active:scale-95 ${kategori === k ? "bg-teal-700 text-white shadow-sm" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-teal-50"}`}>
                  {k}
                </button>
              ))}
            </div>
            <div className="relative sm:ml-auto sm:w-72">
              <label htmlFor="cari-berita" className="sr-only">Cari berita</label>
              <input id="cari-berita" type="search" className="input w-full pr-10" placeholder="🔍 Cari berita…"
                value={cari} onChange={(e) => setCari(e.target.value)} />
              {cari && (
                <button type="button" aria-label="Hapus pencarian" onClick={() => setCari("")}
                  className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">✕</button>
              )}
            </div>
          </div>
          {konten && (
            <p className="mt-2 text-xs text-slate-500" aria-live="polite">
              Menampilkan <strong className="text-emerald-950">{tampil.length}</strong> dari {berita.length} berita
              {kategori !== "Semua" && <> kategori <strong className="text-emerald-950">{kategori}</strong></>}
              {cari.trim() && <> untuk “<strong className="text-emerald-950">{cari.trim()}</strong>”</>}
              {adaFilter && (
                <button type="button" onClick={reset} className="ml-2 font-extrabold text-teal-700 hover:underline">Reset filter</button>
              )}
            </p>
          )}
        </div>

        {!konten && (
          <div className="grid gap-6 lg:grid-cols-3" aria-busy="true" aria-label="Memuat berita">
            <div className="space-y-6 lg:col-span-2">
              <div className="h-80 animate-pulse rounded-3xl bg-slate-200/80" />
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="h-64 animate-pulse rounded-3xl bg-slate-200/80" />
                <div className="h-64 animate-pulse rounded-3xl bg-slate-200/80" />
              </div>
            </div>
            <div className="h-72 animate-pulse rounded-3xl bg-slate-200/80" />
          </div>
        )}

        {konten && tampil.length === 0 && (
          <div>
            <Kosong ikon="📰" judul={berita.length === 0 ? "Belum ada berita diterbitkan" : "Tidak ada berita cocok"}
              sub={berita.length === 0
                ? "Berita baru diterbitkan admin desa dari menu Konten Publik."
                : "Coba kategori atau kata kunci lain."} />
            {adaFilter && (
              <div className="mt-4 text-center">
                <button type="button" onClick={reset} className="btn !px-5 !py-3">Lihat Semua Berita</button>
              </div>
            )}
          </div>
        )}

        {headline && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <div>
                <p className="mb-2 flex items-center gap-2 text-xs font-extrabold tracking-widest text-red-600 uppercase">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" aria-hidden />
                  {adaFilter ? "Hasil Teratas" : "Berita Utama"}
                </p>
                <KartuBerita b={headline} besar />
              </div>
              {sisanya.length > 0 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {sisanya.map((b, i) => <KartuBerita key={b.id} b={b} delay={Math.min(i, 6) * 0.05} />)}
                </div>
              )}
            </div>
            <aside className="h-fit rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm lg:sticky lg:top-[190px]">
              <h2 className="font-extrabold text-emerald-950">🕐 Berita Terbaru Lainnya</h2>
              {terbaruSamping.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">Baru satu berita yang terbit.</p>
              ) : (
                <ol className="mt-4 space-y-1">
                  {terbaruSamping.map((b, i) => (
                    <li key={b.id}>
                      <Link href={`/berita/${b.id}`}
                        className="flex min-h-11 gap-3 rounded-2xl px-2 py-2 transition hover:bg-teal-50/70 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-sm font-extrabold text-white shadow" aria-hidden>{i + 1}</span>
                        <span className="min-w-0">
                          <span className="block leading-snug font-bold text-emerald-950">{b.judul}</span>
                          <span className="block text-xs text-slate-400">{b.kategori} · {tanggal(b.createdAt)}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
              <Link href="/agenda" className="btn mt-5 w-full !py-2.5">🗓️ Lihat Agenda Desa</Link>
            </aside>
          </div>
        )}
      </main>
    </HalamanPublik>
  );
}
