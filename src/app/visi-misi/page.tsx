"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { Kartu, Loading } from "@/components/ui";
import { usePublik, HalamanPublik, KepalaHalaman, Counter } from "@/components/publik";
import { NAMA_DESA } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function VisiMisiPage() {
  const { statistik: data, konten } = usePublik();
  const profil = konten?.profil;
  const misiBaris: string[] = String(profil?.misi ?? "")
    .split("\n").map((s: string) => s.replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean);

  return (
    <HalamanPublik profil={profil}>
      <KepalaHalaman
        eyebrow="Profil Desa" ikon="🎯" judul="Visi & Misi"
        sub={profil?.sejarah ?? `Arah pembangunan ${NAMA_DESA} — visi, misi, dan sambutan kepala desa.`}
      />
      <main className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:py-12">
        {!konten && <Loading />}

        {/* VISI besar 3D */}
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
          className="panel-3d relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-900 via-teal-800 to-teal-600 p-6 text-white shadow-2xl sm:p-10">
          <div aria-hidden className="pola-grid absolute inset-0 opacity-20" />
          <div aria-hidden className="animasi-melayang absolute -top-4 right-6 text-7xl opacity-25">🎯</div>
          <p className="relative text-xs font-bold tracking-widest text-amber-300 uppercase">Visi Desa</p>
          <p className="relative mt-3 max-w-3xl text-2xl leading-relaxed font-extrabold sm:text-3xl">
            {profil?.visi ?? "Visi desa akan ditampilkan di sini setelah diisi admin desa."}
          </p>
        </motion.section>

        {/* MISI bernomor */}
        <section>
          <h2 className="text-2xl font-extrabold tracking-tight text-emerald-950">Misi Desa</h2>
          <p className="mt-1 text-sm text-slate-500">Langkah nyata untuk mewujudkan visi {NAMA_DESA}.</p>
          {misiBaris.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">Misi desa akan ditampilkan di sini setelah diisi admin desa.</p>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {misiBaris.map((m, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07 }}
                  className="kartu-3d h-full rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-800 text-lg font-extrabold text-white shadow-md">{i + 1}</span>
                  <p className="mt-3 leading-relaxed text-slate-700">{m}</p>
                </motion.div>
              ))}
            </div>
          )}
        </section>

        {/* SAMBUTAN KADES + KONTAK */}
        <section className="grid gap-4 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <Kartu>
              <div className="flex flex-wrap gap-5">
                <div className="animasi-melayang flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-teal-100 to-emerald-200 text-4xl shadow-inner" aria-hidden>🧑‍💼</div>
                <div className="min-w-60 flex-1">
                  <h2 className="text-lg font-extrabold text-emerald-950">Sambutan Kepala Desa</h2>
                  <p className="mt-2 leading-relaxed text-slate-600">{profil?.sambutanKades ?? "Sambutan kepala desa menyusul."}</p>
                  {profil?.namaKades && <p className="mt-3 font-bold text-teal-800">— {profil.namaKades}</p>}
                </div>
              </div>
            </Kartu>
          </div>
          <div className="lg:col-span-2">
            <Kartu>
              <h2 className="font-extrabold text-emerald-950">🏛️ Kantor Desa</h2>
              <dl className="mt-3 space-y-2.5 text-sm">
                <div><dt className="text-slate-500">Alamat</dt><dd className="font-semibold">{profil?.alamatKantor ?? NAMA_DESA}</dd></div>
                {profil?.jamLayanan && <div><dt className="text-slate-500">Jam Layanan</dt><dd className="font-semibold">🕗 {profil.jamLayanan}</dd></div>}
                {profil?.telepon && <div><dt className="text-slate-500">Telepon</dt><dd className="font-semibold">☎ {profil.telepon}</dd></div>}
                {profil?.email && <div><dt className="text-slate-500">Email</dt><dd className="font-semibold">✉️ {profil.email}</dd></div>}
              </dl>
              {data && (
                <div className="mt-4 grid grid-cols-2 gap-3 text-center">
                  <div className="rounded-2xl bg-teal-50 px-2 py-3"><p className="text-2xl font-extrabold text-teal-800"><Counter nilai={data.totalPenduduk} /></p><p className="text-xs text-slate-500">Penduduk Aktif</p></div>
                  <div className="rounded-2xl bg-teal-50 px-2 py-3"><p className="text-2xl font-extrabold text-teal-800"><Counter nilai={data.totalKk} /></p><p className="text-xs text-slate-500">Kepala Keluarga</p></div>
                </div>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/layanan" className="btn !py-2">Lihat Layanan</Link>
                <Link href="/berita" className="btn-ghost !py-2">Berita Desa</Link>
              </div>
            </Kartu>
          </div>
        </section>
      </main>
    </HalamanPublik>
  );
}
