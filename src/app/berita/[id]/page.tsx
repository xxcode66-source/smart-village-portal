"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ErrorBox, GambarKonten, Loading, ModalGambarZoom } from "@/components/ui";
import { HalamanPublik } from "@/components/publik";
import { tanggal, NAMA_DESA } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function BeritaDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [berita, setBerita] = useState<any>(null);
  const [lainnya, setLainnya] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [zoom, setZoom] = useState(false);
  const [tersalin, setTersalin] = useState(false);

  useEffect(() => {
    fetch("/api/publik/konten").then((r) => r.json()).then((d) => {
      const semua: any[] = d.berita ?? [];
      const b = semua.find((x) => String(x.id) === id);
      if (!b) { setError("Berita tidak ditemukan atau belum diterbitkan."); return; }
      setBerita(b);
      // Utamakan kategori yang sama, baru berita terbaru lain.
      const sisa = semua.filter((x) => x.id !== b.id);
      setLainnya([...sisa.filter((x) => x.kategori === b.kategori), ...sisa.filter((x) => x.kategori !== b.kategori)].slice(0, 3));
    }).catch(() => setError("Gagal memuat berita. Periksa koneksi lalu muat ulang halaman."));
  }, [id]);

  const menitBaca = berita
    ? Math.max(1, Math.round(`${berita.ringkasan ?? ""} ${berita.isi ?? ""}`.split(/\s+/).filter(Boolean).length / 180))
    : 0;
  const urlHalaman = typeof window !== "undefined" ? window.location.href : "";
  const teksBagikan = berita ? `${berita.judul} — Berita ${NAMA_DESA}\n${urlHalaman}` : "";

  async function salinLink() {
    try {
      await navigator.clipboard.writeText(urlHalaman);
      setTersalin(true);
      setTimeout(() => setTersalin(false), 2500);
    } catch { setTersalin(false); }
  }

  return (
    <HalamanPublik>
      <main className="mx-auto max-w-3xl px-4 py-6 pb-24 sm:py-8 lg:pb-8">
        <nav aria-label="Remah roti" className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
          <Link href="/" className="font-semibold hover:text-teal-700 hover:underline">Beranda</Link>
          <span aria-hidden>›</span>
          <Link href="/berita" className="font-semibold hover:text-teal-700 hover:underline">Berita Desa</Link>
          {berita && (<><span aria-hidden>›</span><span className="max-w-48 truncate font-bold text-emerald-950 sm:max-w-xs" aria-current="page">{berita.judul}</span></>)}
        </nav>

        {error && (
          <div className="mt-4">
            <ErrorBox pesan={error} />
            <Link href="/berita" className="btn mt-4 !px-5 !py-3">← Lihat Semua Berita</Link>
          </div>
        )}
        {!berita && !error && <div className="mt-6"><Loading /></div>}

        {berita && (
          <article className="mt-5">
            <span className="badge bg-amber-100 text-amber-800">{berita.kategori}</span>
            <h1 className="mt-3 text-3xl leading-tight font-extrabold tracking-tight text-emerald-950 sm:text-4xl">{berita.judul}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-3 border-y border-slate-200 py-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-700 font-extrabold text-white" aria-hidden>
                {String(berita.penulis || "D").trim().charAt(0).toUpperCase()}
              </span>
              <p className="min-w-0 flex-1 text-sm text-slate-500">
                <strong className="block text-emerald-950">{berita.penulis}</strong>
                <time dateTime={berita.createdAt}>{tanggal(berita.createdAt)}</time> · {NAMA_DESA} · ±{menitBaca} menit baca
              </p>
            </div>

            <figure className="mt-5">
              <button type="button" onClick={() => setZoom(true)} aria-label="Perbesar gambar berita"
                className="group relative block w-full cursor-zoom-in overflow-hidden rounded-3xl focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none">
                <GambarKonten src={berita.gambarUrl} judul={berita.judul} kategori={berita.kategori} tinggi="h-64 sm:h-80" />
                <span className="badge absolute right-3 bottom-3 bg-black/55 text-white" aria-hidden>🔍 Ketuk untuk zoom</span>
              </button>
              <figcaption className="mt-2 text-center text-xs text-slate-400">{berita.judul}</figcaption>
            </figure>

            {berita.ringkasan && (
              <p className="mt-6 border-l-4 border-amber-500 bg-amber-50/70 py-3 pr-4 pl-4 text-[17px] leading-relaxed font-medium text-slate-700">
                {berita.ringkasan}
              </p>
            )}
            <div className="mt-5 space-y-4 text-[16px] leading-[1.85] whitespace-pre-line text-slate-700">{berita.isi}</div>

            {/* Bagikan */}
            <section aria-label="Bagikan berita" className="mt-10 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-extrabold text-emerald-950">📣 Bagikan ke Warga Lain</h2>
              <p className="mt-1 text-sm text-slate-500">Teruskan kabar desa ini ke grup WA keluarga atau RT.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={`https://wa.me/?text=${encodeURIComponent(teksBagikan)}`} target="_blank" rel="noreferrer"
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#1faa55] px-5 py-3 font-extrabold text-white shadow-sm transition hover:bg-[#178a44] active:scale-95">
                  💬 Bagikan via WhatsApp
                </a>
                <button type="button" onClick={salinLink}
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-slate-100 px-5 py-3 font-extrabold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-200 active:scale-95">
                  {tersalin ? "✅ Link Tersalin" : "🔗 Salin Link"}
                </button>
                <Link href="/berita" className="btn-ghost min-h-12 !px-5">← Berita Lainnya</Link>
              </div>
            </section>
          </article>
        )}

        {lainnya.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-3 text-lg font-extrabold text-emerald-950">📰 Baca Juga</h2>
            <ul className="grid gap-3 sm:grid-cols-3">
              {lainnya.map((b) => (
                <li key={b.id}>
                  <Link href={`/berita/${b.id}`}
                    className="group block h-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none">
                    <GambarKonten src={b.gambarUrl} judul={b.judul} kategori={b.kategori} tinggi="h-28" />
                    <span className="block p-4">
                      <span className="badge bg-amber-100 text-amber-800">{b.kategori}</span>
                      <span className="mt-2 line-clamp-2 block leading-snug font-bold text-emerald-950 group-hover:text-teal-700">{b.judul}</span>
                      <span className="mt-1 block text-xs text-slate-400">{tanggal(b.createdAt)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      {zoom && berita && (
        <ModalGambarZoom src={berita.gambarUrl} judul={berita.judul} kategori={berita.kategori}
          keterangan={berita.judul} onClose={() => setZoom(false)} />
      )}
    </HalamanPublik>
  );
}
