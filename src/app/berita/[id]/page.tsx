"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ErrorBox, GambarKonten, Loading } from "@/components/ui";
import { HalamanPublik } from "@/components/publik";
import { tanggal, NAMA_DESA } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function BeritaDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [berita, setBerita] = useState<any>(null);
  const [lainnya, setLainnya] = useState<any[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/publik/konten").then((r) => r.json()).then((d) => {
      const semua: any[] = d.berita ?? [];
      const b = semua.find((x) => String(x.id) === id);
      if (!b) { setError("Berita tidak ditemukan atau belum diterbitkan."); return; }
      setBerita(b);
      setLainnya(semua.filter((x) => x.id !== b.id).slice(0, 3));
    }).catch(() => setError("Gagal memuat berita."));
  }, [id]);

  return (
    <HalamanPublik>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Link href="/berita" className="text-sm font-bold text-teal-700 hover:underline">← Kembali ke Berita Desa</Link>
        {error && <div className="mt-4"><ErrorBox pesan={error} /></div>}
        {!berita && !error && <div className="mt-6"><Loading /></div>}
        {berita && (
          <article className="mt-4">
            <span className="badge bg-amber-100 text-amber-800">{berita.kategori}</span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-emerald-950">{berita.judul}</h1>
            <p className="mt-2 text-sm text-slate-500">{tanggal(berita.createdAt)} · {berita.penulis} · {NAMA_DESA}</p>
            <div className="mt-5"><GambarKonten src={berita.gambarUrl} judul={berita.judul} kategori={berita.kategori} tinggi="h-64" /></div>
            <p className="mt-6 text-[17px] leading-relaxed font-medium text-slate-700">{berita.ringkasan}</p>
            <div className="mt-4 space-y-4 leading-relaxed whitespace-pre-line text-slate-700">{berita.isi}</div>
          </article>
        )}
        {lainnya.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-3 text-lg font-extrabold text-emerald-950">Berita Lainnya</h2>
            <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
              {lainnya.map((b) => (
                <li key={b.id}>
                  <Link href={`/berita/${b.id}`} className="block px-5 py-4 transition hover:bg-teal-50/60">
                    <span className="badge bg-amber-100 text-amber-800">{b.kategori}</span>
                    <p className="mt-1.5 font-bold text-emerald-950">{b.judul}</p>
                    <p className="text-xs text-slate-400">{tanggal(b.createdAt)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </HalamanPublik>
  );
}
