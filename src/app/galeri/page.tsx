"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GambarKonten, Loading, ModalGambarZoom } from "@/components/ui";
import { usePublik, HalamanPublik, KepalaHalaman, Kosong } from "@/components/publik";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function GaleriPage() {
  const { konten } = usePublik();
  const [kategori, setKategori] = useState("Semua");
  const [terpilih, setTerpilih] = useState<any>(null);
  const [zoom, setZoom] = useState(false);
  const galeri: any[] = konten?.galeri ?? [];
  const daftarKategori = ["Semua", ...new Set(galeri.map((g) => g.kategori))];
  const tampil = galeri.filter((g) => kategori === "Semua" || g.kategori === kategori);

  return (
    <HalamanPublik profil={konten?.profil}>
      <KepalaHalaman
        eyebrow="Dokumentasi" ikon="🖼️" judul="Galeri Desa"
        sub="Kegiatan, fasilitas, dan suasana Desa Kasomalang Kulon. Ketuk foto untuk detail, ketuk lagi gambarnya untuk zoom."
      />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
        <div className="tanpa-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1">
          {daftarKategori.map((k) => (
            <button key={k} onClick={() => setKategori(k)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold whitespace-nowrap transition active:scale-95 ${kategori === k ? "bg-teal-700 text-white shadow-sm" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-teal-50"}`}>
              {k}
            </button>
          ))}
        </div>

        {!konten && <Loading />}
        {konten && tampil.length === 0 && (
          <Kosong ikon="🖼️" judul="Galeri belum ada isinya" sub="Foto kegiatan desa akan tampil di sini setelah diunggah admin desa." />
        )}

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {tampil.map((g, i) => (
            <motion.button key={g.id} type="button" onClick={() => setTerpilih(g)}
              initial={{ opacity: 0, scale: 0.96 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}
              transition={{ delay: (i % 8) * 0.05 }}
              className="kartu-3d group overflow-hidden rounded-3xl border border-slate-200/90 bg-white text-left shadow-sm">
              <div className="relative">
                <GambarKonten src={g.gambarUrl} judul={g.judul} kategori={g.kategori} tinggi="h-36 sm:h-48" />
                <span className="badge absolute top-2 left-2 bg-white/95 text-teal-800 shadow-sm">{g.kategori}</span>
              </div>
              <div className="p-3.5 sm:p-4">
                <p className="leading-snug font-bold text-emerald-950 group-hover:text-teal-700">{g.judul}</p>
                {g.deskripsi && <p className="mt-0.5 line-clamp-2 text-sm text-slate-500">{g.deskripsi}</p>}
              </div>
            </motion.button>
          ))}
        </div>
      </main>

      {/* Lightbox */}
      <AnimatePresence>
        {terpilih && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setTerpilih(null)} role="dialog" aria-label={terpilih.judul}>
            <motion.figure initial={{ scale: 0.92, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="relative">
                <button type="button" onClick={() => setZoom(true)} className="block w-full cursor-zoom-in" title="Klik gambar untuk zoom">
                  <GambarKonten src={terpilih.gambarUrl} judul={terpilih.judul} kategori={terpilih.kategori} tinggi="h-72 sm:h-[28rem]" />
                </button>
                <span className="badge absolute right-3 bottom-3 bg-black/55 text-white">🔍 Klik gambar untuk zoom</span>
                {tampil.length > 1 && (
                  <>
                    <button type="button" aria-label="Foto sebelumnya"
                      className="absolute top-1/2 left-3 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-lg font-bold text-slate-900 shadow transition active:scale-95"
                      onClick={() => { const i = tampil.findIndex((g: any) => g.id === terpilih.id); setTerpilih(tampil[(i - 1 + tampil.length) % tampil.length]); }}>‹</button>
                    <button type="button" aria-label="Foto berikutnya"
                      className="absolute top-1/2 right-3 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-lg font-bold text-slate-900 shadow transition active:scale-95"
                      onClick={() => { const i = tampil.findIndex((g: any) => g.id === terpilih.id); setTerpilih(tampil[(i + 1) % tampil.length]); }}>›</button>
                  </>
                )}
              </div>
              <figcaption className="p-5">
                <span className="badge bg-teal-100 text-teal-800">{terpilih.kategori}</span>
                <p className="mt-2 text-lg font-extrabold text-emerald-950">{terpilih.judul}</p>
                {terpilih.deskripsi && <p className="mt-1 text-sm text-slate-500">{terpilih.deskripsi}</p>}
                <div className="mt-4 flex gap-2">
                  <button className="btn flex-1" onClick={() => setZoom(true)}>🔍 Zoom Gambar</button>
                  <button className="btn-ghost flex-1" onClick={() => setTerpilih(null)}>Tutup</button>
                </div>
              </figcaption>
            </motion.figure>
          </motion.div>
        )}
      </AnimatePresence>
      {zoom && terpilih && (
        <ModalGambarZoom
          src={terpilih.gambarUrl}
          judul={terpilih.judul}
          kategori={terpilih.kategori}
          keterangan={terpilih.deskripsi ?? undefined}
          onClose={() => setZoom(false)}
        />
      )}
    </HalamanPublik>
  );
}
