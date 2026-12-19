"use client";
import { useState } from "react";
import Link from "next/link";
import { Loading } from "@/components/ui";
import { usePublik, HalamanPublik, KepalaHalaman, KartuAgenda, Kosong } from "@/components/publik";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function AgendaPage() {
  const { statistik: data, konten } = usePublik();
  const [kategori, setKategori] = useState("Semua");
  const jadwal: any[] = data?.jadwal ?? [];
  const daftarKategori = ["Semua", ...new Set(jadwal.map((j) => String(j.kategori).replaceAll("_", " ")))];
  const tampil = jadwal.filter((j) => kategori === "Semua" || String(j.kategori).replaceAll("_", " ") === kategori);

  return (
    <HalamanPublik profil={konten?.profil}>
      <KepalaHalaman
        eyebrow="Jadwal" ikon="🗓️" judul="Agenda Desa"
        sub="Musdes, posyandu, kerja bakti, rapat, dan kegiatan warga Desa Kasomalang Kulon yang akan datang."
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

        {!data && <Loading />}
        {data && tampil.length === 0 && (
          <Kosong ikon="🗓️" judul="Belum ada agenda terdekat" sub="Agenda baru akan tampil di sini setelah dijadwalkan perangkat desa. Pantau juga Berita Desa untuk pengumuman." />
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {tampil.map((j, i) => <KartuAgenda key={j.id} j={j} delay={i * 0.05} />)}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/berita" className="btn">📰 Baca Berita Desa</Link>
          <Link href="/layanan" className="btn-ghost">✉️ Layanan Warga</Link>
        </div>
      </main>
    </HalamanPublik>
  );
}
