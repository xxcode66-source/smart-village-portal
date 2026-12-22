"use client";
import { useState } from "react";
import Link from "next/link";
import { Kartu, ErrorBox, StatusBadge, api } from "@/components/ui";
import { usePublik, HalamanPublik, KepalaHalaman } from "@/components/publik";
import { rupiah, tanggalWaktu } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function CekStatusPage() {
  const { konten } = usePublik();
  const [kode, setKode] = useState("");
  const [nik, setNik] = useState("");
  const [hasil, setHasil] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(""); setHasil(null);
    try {
      setHasil(await api("/api/publik/cek-status", {
        method: "POST",
        body: JSON.stringify({ kode: kode.trim().toUpperCase(), nik }),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kode tiket dan NIK tidak cocok.");
    } finally { setLoading(false); }
  }

  return (
    <HalamanPublik profil={konten?.profil}>
      <KepalaHalaman
        eyebrow="Layanan Warga" ikon="🔎" judul="Cek Status Pengajuan"
        sub="Tanpa login: masukkan kode tiket yang Anda terima saat mengajukan surat, laporan, atau order ojek, ditambah NIK Anda. Yang tampil hanya statusnya — isi pengajuan tidak ditampilkan ke publik."
      />
      <main className="mx-auto max-w-2xl px-4 py-8 sm:py-10">
        <Kartu>
          <form onSubmit={submit} className="grid gap-4">
            {error && <ErrorBox pesan={error} />}
            <div>
              <label className="label">Kode Tiket</label>
              <input className="input font-mono uppercase" placeholder="mis. SRT-7K4M9Q / LPR-… / OJK-…"
                value={kode} onChange={(e) => setKode(e.target.value.toUpperCase())} required />
              <p className="mt-1 text-xs text-slate-500">Kode tiket terlihat di Portal Warga pada riwayat surat/laporan/order Anda.</p>
            </div>
            <div>
              <label className="label">NIK (16 digit)</label>
              <input className="input" inputMode="numeric" maxLength={16} value={nik}
                onChange={(e) => setNik(e.target.value.replace(/\D/g, ""))} required />
            </div>
            <button className="btn !py-3.5" disabled={loading}>{loading ? "Memeriksa…" : "🔎 Cek Status"}</button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-500">
            Lupa kode tiket? <Link href="/login-warga" className="font-semibold text-teal-700">Login Portal Warga</Link> untuk melihat riwayat lengkap.
          </p>
        </Kartu>

        {hasil?.ditemukan && (
          <div className="mt-4">
            <Kartu>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold tracking-widest text-teal-700 uppercase">{hasil.jenis} · {hasil.kodeTiket}</p>
                  <h2 className="mt-1 text-xl font-extrabold text-emerald-950">{hasil.judul}</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Diajukan {tanggalWaktu(hasil.diajukanPada)} · terakhir berubah {tanggalWaktu(hasil.diperbaruiPada)}
                  </p>
                  {hasil.nomorSurat && <p className="mt-1 text-sm">Nomor surat: <strong>{hasil.nomorSurat}</strong></p>}
                  {hasil.tarif != null && <p className="mt-1 text-sm">Tarif: <strong>{rupiah(hasil.tarif)}</strong> (bayar langsung ke driver)</p>}
                  {hasil.driver && <p className="mt-1 text-sm">Driver: <strong>{hasil.driver.nama}</strong> · {hasil.driver.motor} · {hasil.driver.platNomor}</p>}
                </div>
                <StatusBadge status={hasil.status} />
              </div>
              {hasil.catatanAdmin && (
                <p className="mt-3 rounded-2xl bg-orange-50 p-3.5 text-sm text-orange-900">
                  Catatan desa: {hasil.catatanAdmin} — login Portal Warga untuk memperbaikinya.
                </p>
              )}
              {hasil.tanggapan && (
                <p className="mt-3 rounded-2xl bg-teal-50 p-3.5 text-sm text-teal-900">Tanggapan desa: {hasil.tanggapan}</p>
              )}
              <h3 className="mt-5 mb-3 font-extrabold text-emerald-950">Perjalanan Status</h3>
              <ol className="relative space-y-4 border-l-2 border-teal-100 pl-5">
                {(hasil.timeline ?? []).map((t: any, i: number) => (
                  <li key={i} className="relative">
                    <span aria-hidden className="absolute top-1 -left-[27px] h-3.5 w-3.5 rounded-full bg-teal-600 ring-4 ring-teal-100" />
                    <StatusBadge status={t.status} />
                    <span className="ml-2 text-sm text-slate-500">{tanggalWaktu(t.pada)}</span>
                  </li>
                ))}
              </ol>
            </Kartu>
          </div>
        )}
      </main>
    </HalamanPublik>
  );
}
