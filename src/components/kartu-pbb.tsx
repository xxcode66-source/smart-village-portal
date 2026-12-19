"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { rupiah, tanggal, TAHUN_PBB } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Kartu PBB bersama: dipakai Admin PBB, profil warga (Citizen 360),
 * dan Portal Warga supaya tampilannya konsisten dan rapi.
 * Klik kepala kartu / tombol Detail membuka modal besar yang bisa
 * di-zoom (+/−) — untuk perangkat yang membaca dari HP di lapangan.
 */
export function KartuPbb({
  sppt, pemilik, statusKepemilikan, keterangan, aksi, onTahunBelumBayar, labelTahunBelumBayar = "📷 Upload Bukti",
}: {
  sppt: any;
  pemilik?: { namaLengkap: string; nik: string } | null;
  statusKepemilikan?: string;
  keterangan?: string | null;
  aksi?: React.ReactNode;
  onTahunBelumBayar?: (tagihan: any) => void;
  labelTahunBelumBayar?: string;
}) {
  const [detail, setDetail] = useState(false);
  const [zoom, setZoom] = useState(1);
  const tagihan: any[] = sppt.tagihan ?? [];
  const tunggakan = tagihan.filter((t) => t.statusBayar === "BELUM_BAYAR");
  const totalTunggakan = tunggakan.reduce((a, t) => a + t.nominalPajak, 0);
  const kepemilikan: any[] = sppt.kepemilikan ?? [];
  const aktif = kepemilikan.filter((k) => k.statusKepemilikan === "AKTIF");
  const riwayat = kepemilikan.filter((k) => k.statusKepemilikan !== "AKTIF");
  const namaPemilik = pemilik?.namaLengkap ?? aktif[0]?.penduduk?.namaLengkap ?? null;
  const nikPemilik = pemilik?.nik ?? aktif[0]?.penduduk?.nik ?? null;
  const namaBeda = namaPemilik && sppt.namaWpSppt && !sppt.namaWpSppt.toLowerCase().includes(namaPemilik.toLowerCase().split(" ")[0]);

  useEffect(() => {
    if (!detail) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setDetail(false); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [detail]);

  const inisial = (namaPemilik ?? sppt.namaWpSppt ?? "?").split(" ").slice(0, 2).map((s: string) => s[0]).join("").toUpperCase();

  return (
    <>
      <motion.article
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}
        className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm"
      >
        {/* Kepala kartu: identitas pemilik aktual, klik untuk detail */}
        <button type="button" onClick={() => { setZoom(1); setDetail(true); }}
          className="block w-full bg-gradient-to-br from-emerald-950 via-teal-900 to-teal-700 p-4 text-left text-white transition hover:brightness-110 sm:p-5"
          title="Klik untuk detail besar (bisa di-zoom)">
          <div className="flex items-start gap-3.5">
            <span aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-lg font-extrabold ring-1 ring-white/30 backdrop-blur">
              {namaPemilik ? inisial : "⚠️"}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="truncate text-lg leading-tight font-extrabold sm:text-xl">
                  {namaPemilik ?? "Belum tertaut NIK"}
                </span>
                {statusKepemilikan && statusKepemilikan !== "AKTIF" && (
                  <span className="badge bg-white/20 text-white">{statusKepemilikan.replaceAll("_", " ")}</span>
                )}
                {namaBeda && <span className="badge bg-amber-400 text-amber-950">SPPT masih nama lama</span>}
              </span>
              <span className="mt-1 block text-sm text-teal-100">
                {nikPemilik ? <>NIK <span className="font-mono font-semibold tracking-wide">{nikPemilik}</span></> : "Tautkan ke NIK pemilik supaya muncul di Portal Warga"}
              </span>
              <span className="mt-0.5 block truncate text-sm text-teal-100/80">
                Nama WP di SPPT: <strong className="text-white">{sppt.namaWpSppt}</strong>
              </span>
            </span>
            <span className={`shrink-0 rounded-2xl px-3 py-2 text-center ${tunggakan.length ? "bg-red-500/90" : "bg-emerald-400/90 text-emerald-950"}`}>
              <span className="block text-[11px] font-bold tracking-wide uppercase">{tunggakan.length ? "Tunggakan" : "Status"}</span>
              <span className="block text-sm font-extrabold whitespace-nowrap">
                {tunggakan.length ? rupiah(totalTunggakan) : "✅ Lunas"}
              </span>
              {tunggakan.length > 0 && <span className="block text-[11px]">{tunggakan.length} tahun</span>}
            </span>
          </div>
        </button>

        <div className="p-4 sm:p-5">
          {/* Chip identitas objek */}
          <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
            <span className="badge bg-slate-900 font-mono text-white">NOP {sppt.nop}</span>
            <span className="badge bg-teal-100 text-teal-800">📍 {sppt.dusun} · RT {sppt.rt}/RW {sppt.rw}</span>
            <span className="badge bg-slate-100 text-slate-600">🌱 Bumi {sppt.luasBumi} m²</span>
            <span className="badge bg-slate-100 text-slate-600">🏠 Bangunan {sppt.luasBangunan} m²</span>
          </div>
          <p className="mt-2.5 text-sm text-slate-500">{sppt.alamatObjek}</p>
          {keterangan && <p className="mt-1.5 rounded-xl bg-amber-50 p-2.5 text-sm text-amber-900">{keterangan}</p>}

          {/* Tahun-tahun sebagai pil rapi (bukan tabel sempit) */}
          <div className="mt-4 grid grid-cols-4 gap-2">
            {TAHUN_PBB.map((t) => {
              const tag = tagihan.find((x) => x.tahun === t);
              if (!tag) return (
                <div key={t} className="rounded-2xl bg-slate-50 px-1 py-2.5 text-center text-xs text-slate-400 ring-1 ring-slate-100">
                  <span className="block font-bold">{t}</span><span className="mt-0.5 block">—</span>
                </div>
              );
              if (tag.statusBayar === "LUNAS") return (
                <div key={t} className="rounded-2xl bg-emerald-50 px-1 py-2.5 text-center text-xs font-bold text-emerald-700 ring-1 ring-emerald-100">
                  <span className="block">{t}</span><span className="mt-0.5 block">✅ Lunas</span>
                </div>
              );
              const isi = (
                <>
                  <span className="block">{t}</span>
                  <span className="mt-0.5 block text-[13px]">{rupiah(tag.nominalPajak)}</span>
                  {onTahunBelumBayar && <span className="mt-1.5 block rounded-lg bg-teal-700 px-1 py-1 text-[11px] text-white">{labelTahunBelumBayar}</span>}
                </>
              );
              return onTahunBelumBayar ? (
                <button key={t} type="button" onClick={() => onTahunBelumBayar(tag)}
                  className="rounded-2xl bg-red-50 px-1 py-2.5 text-center text-xs font-bold text-red-600 ring-1 ring-red-100 transition active:scale-95">
                  {isi}
                </button>
              ) : (
                <div key={t} className="rounded-2xl bg-red-50 px-1 py-2.5 text-center text-xs font-bold text-red-600 ring-1 ring-red-100">{isi}</div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => { setZoom(1); setDetail(true); }} className="btn-ghost !px-4 !py-2.5 text-sm">
              🔍 Detail &amp; Zoom
            </button>
            {aksi}
          </div>
        </div>
      </motion.article>

      {/* Modal detail besar + zoom */}
      <AnimatePresence>
        {detail && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={() => setDetail(false)} role="dialog" aria-modal="true" aria-label={`Detail SPPT ${sppt.nop}`}>
            <motion.div initial={{ y: 40, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 24, opacity: 0 }}
              className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
              onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-2 bg-emerald-950 px-4 py-3 text-white sm:px-5">
                <p className="min-w-0 flex-1 truncate font-extrabold">🧾 Detail SPPT · {namaPemilik ?? sppt.namaWpSppt}</p>
                <button type="button" aria-label="Perkecil" disabled={zoom <= 0.8}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-lg font-bold transition active:scale-95 disabled:opacity-40"
                  onClick={() => setZoom((z) => Math.max(0.8, +(z - 0.15).toFixed(2)))}>−</button>
                <span className="w-12 text-center text-sm font-bold">{Math.round(zoom * 100)}%</span>
                <button type="button" aria-label="Perbesar" disabled={zoom >= 1.6}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-lg font-bold transition active:scale-95 disabled:opacity-40"
                  onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}>+</button>
                <button type="button" aria-label="Tutup detail"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white font-bold text-slate-900 transition active:scale-95"
                  onClick={() => setDetail(false)}>✕</button>
              </div>

              <div className="overflow-y-auto p-4 sm:p-6">
                {/* zoom CSS: memperbesar teks+layout modal untuk dibaca di lapangan */}
                <div style={{ zoom } as React.CSSProperties}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold tracking-widest text-teal-700 uppercase">Pemilik aktual (tertaut NIK)</p>
                      <p className="mt-1 text-2xl font-extrabold text-emerald-950">{namaPemilik ?? "⚠️ Belum tertaut NIK"}</p>
                      {nikPemilik && <p className="font-mono text-sm font-semibold tracking-wide text-slate-600">NIK {nikPemilik}</p>}
                    </div>
                    <span className={`rounded-2xl px-4 py-2.5 text-center ${tunggakan.length ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-800"}`}>
                      <span className="block text-[11px] font-bold tracking-wide uppercase">{tunggakan.length ? "Total tunggakan" : "Status"}</span>
                      <span className="block text-lg font-extrabold">{tunggakan.length ? rupiah(totalTunggakan) : "✅ Lunas semua"}</span>
                    </span>
                  </div>

                  <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                    {[
                      ["NOP (PBB ID)", sppt.nop],
                      ["Nama WP di SPPT", sppt.namaWpSppt],
                      ["Alamat objek pajak", sppt.alamatObjek],
                      ["Wilayah", `${sppt.dusun} · RT ${sppt.rt}/RW ${sppt.rw}`],
                      ["Luas bumi", `${sppt.luasBumi} m²`],
                      ["Luas bangunan", `${sppt.luasBangunan} m²`],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-100">
                        <dt className="text-xs font-bold tracking-wide text-slate-500 uppercase">{k}</dt>
                        <dd className="mt-0.5 font-bold break-words text-emerald-950">{v}</dd>
                      </div>
                    ))}
                  </dl>

                  {namaBeda && (
                    <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
                      ℹ️ Nama tercetak di SPPT (<strong>{sppt.namaWpSppt}</strong>) berbeda dengan pemilik aktual
                      (<strong>{namaPemilik}</strong>). Di sistem desa pemilik aktualnya sudah benar; perubahan nama
                      pada SPPT fisik diajukan ke Bapenda/BKD kabupaten.
                    </p>
                  )}

                  <h3 className="mt-6 font-extrabold text-emerald-950">Tagihan per Tahun</h3>
                  <ul className="mt-2 divide-y divide-slate-100 text-sm">
                    {[...tagihan].sort((a, b) => b.tahun - a.tahun).map((t) => (
                      <li key={t.tahun} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                        <span className="font-bold">PBB {t.tahun}</span>
                        <span className="text-slate-500">{rupiah(t.nominalPajak)}</span>
                        {t.statusBayar === "LUNAS"
                          ? <span className="badge bg-emerald-100 text-emerald-800">✅ Lunas{t.tanggalBayar ? ` · ${tanggal(t.tanggalBayar)}` : ""}</span>
                          : <span className="badge bg-red-100 text-red-700">Belum bayar</span>}
                      </li>
                    ))}
                    {tagihan.length === 0 && <li className="py-2.5 text-slate-500">Belum ada tagihan tercatat.</li>}
                  </ul>

                  {(aktif.length > 0 || riwayat.length > 0) && (
                    <>
                      <h3 className="mt-6 font-extrabold text-emerald-950">Riwayat Kepemilikan</h3>
                      <ul className="mt-2 space-y-2 text-sm">
                        {aktif.map((k) => (
                          <li key={k.id} className="rounded-2xl bg-teal-50 p-3.5 ring-1 ring-teal-100">
                            <span className="badge bg-teal-700 text-white">Pemilik aktif</span>
                            <p className="mt-1.5 font-bold text-emerald-950">{k.penduduk.namaLengkap} <span className="font-mono text-xs font-semibold text-slate-500">NIK {k.penduduk.nik}</span></p>
                            {k.keterangan && <p className="mt-0.5 text-slate-600">{k.keterangan}</p>}
                          </li>
                        ))}
                        {riwayat.map((k) => (
                          <li key={k.id} className="rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-100">
                            <span className="badge bg-slate-200 text-slate-600">Pemilik lama</span>
                            <p className="mt-1.5 font-bold text-slate-700">{k.penduduk.namaLengkap} <span className="font-mono text-xs font-semibold text-slate-400">NIK {k.penduduk.nik}</span></p>
                            {k.keterangan && <p className="mt-0.5 text-slate-500">{k.keterangan}</p>}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              </div>
              <div className="border-t border-slate-100 p-4">
                <button type="button" className="btn w-full" onClick={() => setDetail(false)}>Tutup</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
