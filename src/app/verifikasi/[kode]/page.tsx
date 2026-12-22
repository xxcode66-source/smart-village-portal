"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { Kartu, Loading } from "@/components/ui";
import { usePublik, HalamanPublik, KepalaHalaman } from "@/components/publik";
import { tanggalWaktu, NAMA_DESA } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function VerifikasiSuratPage({ params }: { params: Promise<{ kode: string }> }) {
  const { kode } = use(params);
  const { konten } = usePublik();
  const [hasil, setHasil] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/publik/verifikasi-surat?kode=${encodeURIComponent(kode)}`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok && !("valid" in d)) throw new Error(d.error ?? "Verifikasi gagal.");
        setHasil(d);
      })
      .catch((e) => setError(e.message));
  }, [kode]);

  return (
    <HalamanPublik profil={konten?.profil}>
      <KepalaHalaman
        eyebrow="Verifikasi Surat" ikon="✅" judul="Cek Keaslian Surat"
        sub={`Halaman ini membuktikan surat benar-benar terbit dari Pemerintah ${NAMA_DESA}. Isi surat dan NIK pemohon tidak ditampilkan.`}
      />
      <main className="mx-auto max-w-2xl px-4 py-8 sm:py-10">
        {!hasil && !error && <Loading />}
        {error && (
          <Kartu><p className="text-center font-bold text-red-700">{error}</p></Kartu>
        )}
        {hasil && (
          <Kartu>
            <div className="text-center">
              <p className="text-6xl" aria-hidden>{hasil.valid ? "✅" : "⛔"}</p>
              <h2 className={`mt-3 text-2xl font-extrabold ${hasil.valid ? "text-emerald-800" : "text-red-700"}`}>
                {hasil.valid ? "Surat ASLI Terverifikasi" : "Surat TIDAK Terverifikasi"}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">{hasil.pesan}</p>
            </div>
            {hasil.valid && (
              <dl className="mx-auto mt-6 grid max-w-md gap-3 text-sm">
                {[
                  ["Nomor Surat", hasil.nomorSurat],
                  ["Jenis Surat", hasil.jenisSurat],
                  ["Atas Nama", hasil.atasNamaSebagian ?? "-"],
                  ["Dusun", hasil.dusun ?? "-"],
                  ["Tanggal Terbit", tanggalWaktu(hasil.tanggalTerbit)],
                  ["Penerbit", `Pemerintah ${NAMA_DESA}`],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-4 rounded-2xl bg-teal-50/70 px-4 py-3 ring-1 ring-teal-100">
                    <dt className="shrink-0 text-slate-500">{k}</dt>
                    <dd className="text-right font-bold text-emerald-950">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            <p className="mt-6 text-center text-sm text-slate-500">
              Ragu dengan surat yang Anda terima? Konfirmasikan nomor suratnya langsung ke kantor desa.{" "}
              <Link href="/" className="font-semibold text-teal-700">Kembali ke Beranda</Link>
            </p>
          </Kartu>
        )}
      </main>
    </HalamanPublik>
  );
}
