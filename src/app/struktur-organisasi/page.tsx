"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Kartu, Loading, GambarKonten } from "@/components/ui";
import { usePublik, HalamanPublik, KepalaHalaman, Kosong } from "@/components/publik";
import { linkWa, NAMA_DESA } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
const KELOMPOK: [string, string, string][] = [
  ["KADES", "Kepala Desa", "👑"],
  ["SEKDES", "Sekretaris Desa", "🗂️"],
  ["KAUR_KASI", "Kaur & Kasi", "🧑‍💼"],
  ["KADUS", "Kepala Dusun", "🏡"],
  ["RW", "Ketua RW", "🏘️"],
  ["RT", "Ketua RT", "🏠"],
  ["LAINNYA", "Perangkat Lainnya", "👥"],
];

export default function StrukturOrganisasiPage() {
  const { konten } = usePublik();
  const [perangkat, setPerangkat] = useState<any[] | null>(null);
  useEffect(() => {
    fetch("/api/publik/struktur")
      .then((r) => r.json())
      .then((d) => setPerangkat(d.perangkat ?? []))
      .catch(() => setPerangkat([]));
  }, []);

  return (
    <HalamanPublik profil={konten?.profil}>
      <KepalaHalaman
        eyebrow="Profil Desa" ikon="🏛️" judul="Struktur Organisasi"
        sub={`Perangkat ${NAMA_DESA}: kepala desa, sekretaris, kaur/kasi, kepala dusun, sampai ketua RW dan RT. Kenali perangkat wilayah Anda.`}
      />
      <main className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:py-10">
        {perangkat === null && <Loading />}
        {perangkat !== null && perangkat.length === 0 && (
          <Kosong ikon="🏛️" judul="Struktur organisasi belum diisi"
            sub="Admin desa dapat mengisi nama, jabatan, dan foto perangkat lewat menu admin Struktur Organisasi." />
        )}
        {perangkat !== null && KELOMPOK.map(([kategori, label, ikon]) => {
          const daftar = perangkat.filter((p) => p.kategori === kategori);
          if (!daftar.length) return null;
          return (
            <section key={kategori}>
              <h2 className="text-xl font-extrabold tracking-tight text-emerald-950 sm:text-2xl">
                <span aria-hidden className="mr-2">{ikon}</span>{label}
              </h2>
              <div className={`mt-4 grid gap-4 ${kategori === "KADES" ? "sm:max-w-md" : "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"}`}>
                {daftar.map((p, i) => (
                  <motion.article
                    key={p.id}
                    initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-30px" }} transition={{ delay: (i % 8) * 0.05 }}
                    className="kartu-3d overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm"
                  >
                    {p.fotoUrl ? (
                      <GambarKonten src={p.fotoUrl} judul={p.nama} kategori={p.jabatan} tinggi="h-52" />
                    ) : (
                      <div className="flex h-40 flex-col items-center justify-center gap-1 bg-gradient-to-br from-teal-700 to-emerald-900 text-white">
                        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-white/15 text-4xl ring-2 ring-white/30" aria-hidden>
                          {p.nama.trim().charAt(0).toUpperCase() || "?"}
                        </span>
                        <span className="text-[11px] text-teal-100">Foto menyusul dari admin desa</span>
                      </div>
                    )}
                    <div className="p-4 text-center">
                      <h3 className="leading-snug font-extrabold text-emerald-950">{p.nama}</h3>
                      <p className="mt-0.5 text-sm font-semibold text-teal-700">{p.jabatan}</p>
                      {(p.dusun || p.rw || p.rt) && (
                        <p className="mt-1 text-xs text-slate-500">
                          📍 {[p.dusun, p.rw ? `RW ${p.rw}` : null, p.rt ? `RT ${p.rt}` : null].filter(Boolean).join(" · ")}
                        </p>
                      )}
                      {p.noWa && (
                        <a href={linkWa(p.noWa, `Halo ${p.jabatan}, saya warga ${NAMA_DESA}.`)}
                          target="_blank" rel="noreferrer"
                          className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1faa55] px-3 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#178a44] active:scale-[0.97]">
                          💬 Chat WA
                        </a>
                      )}
                    </div>
                  </motion.article>
                ))}
              </div>
            </section>
          );
        })}
        {perangkat !== null && perangkat.length > 0 && (
          <Kartu>
            <p className="text-sm text-slate-600">
              Belum menemukan perangkat wilayah Anda, atau nama/fotonya belum sesuai?
              Sampaikan lewat menu <strong>Laporan</strong> di Portal Warga, atau datang langsung ke kantor desa pada jam layanan.
            </p>
          </Kartu>
        )}
      </main>
    </HalamanPublik>
  );
}
