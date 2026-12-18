"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useInView, animate } from "framer-motion";
import { NavPublik, Kartu, ErrorBox } from "@/components/ui";
import { rupiah, tanggalWaktu, NAMA_DESA, KECAMATAN, KABUPATEN } from "@/lib/format";

type Statistik = { totalPenduduk: number; totalKk: number; laki: number; perempuan: number; tahunIni: number; targetPbb: number; realisasiPbb: number; jadwal: { id: number; judulKegiatan: string; kategori: string; tanggalMulai: string; lokasi: string }[] };

function Counter({ nilai }: { nilai: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const terlihat = useInView(ref, { once: true });
  useEffect(() => {
    if (!terlihat || !ref.current) return;
    const kontrol = animate(0, nilai, { duration: 1.2, onUpdate: (v) => { if (ref.current) ref.current.textContent = Math.round(v).toLocaleString("id-ID"); } });
    return () => kontrol.stop();
  }, [terlihat, nilai]);
  return <span ref={ref}>0</span>;
}

export default function PortalPublik() {
  const [data, setData] = useState<Statistik | null>(null);
  const [error, setError] = useState("");
  const [nik, setNik] = useState("");
  const [cek, setCek] = useState<string>("");
  const [cekLoading, setCekLoading] = useState(false);

  useEffect(() => {
    fetch("/api/publik/statistik").then(async (r) => {
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Gagal memuat statistik.");
      setData(d);
    }).catch((e) => setError(e.message));
  }, []);

  async function cekNik(e: React.FormEvent) {
    e.preventDefault();
    setCekLoading(true); setCek("");
    try {
      const r = await fetch("/api/publik/cek", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nik }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setCek(d.terdaftar ? `Terdaftar: ${d.namaSebagian} — NIK ${d.nikTersensor}, Dusun ${d.dusun}, status ${d.statusPenduduk}.` : "NIK tidak ditemukan di data desa.");
    } catch (err) { setCek(err instanceof Error ? err.message : "Gagal mengecek."); }
    setCekLoading(false);
  }

  const persenPbb = data && data.targetPbb > 0 ? Math.round((data.realisasiPbb / data.targetPbb) * 100) : 0;

  return (
    <div>
      <NavPublik />
      <section className="bg-gradient-to-br from-emerald-950 via-teal-800 to-teal-600 text-white">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-sm font-semibold tracking-widest text-amber-300 uppercase">{KECAMATAN} · {KABUPATEN}</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="mt-2 max-w-2xl text-4xl font-extrabold sm:text-5xl">Selamat datang di {NAMA_DESA}</motion.h1>
          <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} className="mt-4 max-w-2xl text-teal-50">Pelayanan desa terintegrasi dalam satu portal: kependudukan, bantuan sosial, PBB, persuratan, dan arsip — transparan untuk warga, rapi untuk perangkat desa.</motion.p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login-warga" className="btn-amber">Masuk Portal Warga</Link>
            <Link href="/daftar-warga" className="inline-flex items-center rounded-xl border border-white/40 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10">Daftar Akun Warga</Link>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-10">
        {error && <ErrorBox pesan={error} />}
        {data && (
          <>
            <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                ["Total Penduduk", data.totalPenduduk], ["Kepala Keluarga", data.totalKk],
                ["Laki-laki", data.laki], ["Perempuan", data.perempuan],
              ].map(([label, nilai], i) => (
                <Kartu key={label as string} delay={i * 0.07}>
                  <p className="text-3xl font-extrabold text-teal-800"><Counter nilai={nilai as number} /></p>
                  <p className="mt-1 text-sm text-slate-500">{label}</p>
                </Kartu>
              ))}
            </section>

            <section className="grid gap-4 lg:grid-cols-2">
              <Kartu>
                <h2 className="font-bold text-emerald-950">Transparansi PBB {data.tahunIni}</h2>
                <p className="mt-2 text-sm text-slate-600">Realisasi <strong>{rupiah(data.realisasiPbb)}</strong> dari target {rupiah(data.targetPbb)} ({persenPbb}%).</p>
                <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-200">
                  <motion.div initial={{ width: 0 }} whileInView={{ width: `${persenPbb}%` }} viewport={{ once: true }} transition={{ duration: 1 }} className="h-full rounded-full bg-gradient-to-r from-teal-600 to-amber-500" />
                </div>
              </Kartu>
              <Kartu>
                <h2 className="font-bold text-emerald-950">Cek Data Terbatas</h2>
                <p className="mt-1 text-sm text-slate-500">Konfirmasi NIK terdaftar. NIK selalu ditampilkan tersensor demi privasi.</p>
                <form onSubmit={cekNik} className="mt-3 flex gap-2">
                  <input className="input" inputMode="numeric" maxLength={16} placeholder="16 digit NIK" value={nik} onChange={(e) => setNik(e.target.value.replace(/\D/g, ""))} required />
                  <button className="btn shrink-0" disabled={cekLoading}>{cekLoading ? "…" : "Cek"}</button>
                </form>
                {cek && <p className="mt-3 rounded-xl bg-teal-50 p-3 text-sm text-teal-900">{cek}</p>}
              </Kartu>
            </section>

            <section>
              <h2 className="mb-4 text-xl font-extrabold text-emerald-950">Agenda Desa</h2>
              {data.jadwal.length === 0 ? <p className="text-sm text-slate-500">Belum ada agenda terdekat.</p> : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {data.jadwal.map((j, i) => (
                    <Kartu key={j.id} delay={i * 0.06}>
                      <span className="badge bg-amber-100 text-amber-800">{j.kategori.replaceAll("_", " ")}</span>
                      <h3 className="mt-2 font-bold">{j.judulKegiatan}</h3>
                      <p className="mt-1 text-sm text-slate-500">{tanggalWaktu(j.tanggalMulai)} · {j.lokasi}</p>
                    </Kartu>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
      <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500">Smart Village Portal · {NAMA_DESA}</footer>
    </div>
  );
}
