"use client";
import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Kartu, ErrorBox } from "@/components/ui";
import {
  usePublik, Counter, HalamanPublik, JudulSection, LAYANAN,
  KartuBerita, KartuProduk, KartuAgenda,
} from "@/components/publik";
import { rupiah, NAMA_DESA, KECAMATAN, KABUPATEN } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */

// Beranda = INSIGHT saja (v3): ringkasan desa + cuplikan tiap menu.
// Detailnya masing-masing di page baru: /visi-misi /layanan /berita
// /galeri /marketplace /agenda.
const MENU_CEPAT = [
  ["🎯", "Visi Misi", "Profil & arah desa", "/visi-misi", "from-emerald-600 to-teal-800"],
  ["✉️", "Layanan", "Surat, PBB, laporan", "/layanan", "from-sky-600 to-blue-800"],
  ["📰", "Berita", "Kabar & pengumuman", "/berita", "from-amber-500 to-orange-700"],
  ["🖼️", "Galeri", "Foto kegiatan desa", "/galeri", "from-violet-600 to-purple-800"],
  ["🛍️", "Marketplace", "Produk UMKM warga", "/marketplace", "from-orange-500 to-red-600"],
  ["🗓️", "Agenda", "Jadwal kegiatan", "/agenda", "from-teal-600 to-emerald-800"],
] as const;

export default function PortalPublik() {
  const { statistik: data, konten, error } = usePublik();
  const [nik, setNik] = useState("");
  const [cek, setCek] = useState("");
  const [cekLoading, setCekLoading] = useState(false);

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
  const profil = konten?.profil;
  const berita: any[] = konten?.berita ?? [];
  const produk: any[] = konten?.produk ?? [];

  return (
    <HalamanPublik profil={profil}>
      {/* HERO 3D */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-teal-900 to-teal-600 text-white">
        <div aria-hidden className="pola-grid absolute inset-0 opacity-20" />
        <div aria-hidden className="animasi-melayang absolute top-10 left-[6%] hidden h-20 w-20 rounded-[1.6rem] bg-amber-400/25 lg:block" style={{ transform: "rotate(16deg)" }} />
        <div aria-hidden className="animasi-melayang-lambat absolute -bottom-16 left-[38%] hidden h-36 w-36 rounded-full bg-teal-300/20 blur-md lg:block" />
        <div aria-hidden className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:py-16 lg:grid-cols-2 lg:py-20">
          <div>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-sm font-semibold tracking-widest text-amber-300 uppercase">
              {KECAMATAN} · {KABUPATEN}
            </motion.p>
            <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Selamat datang di <span className="bg-gradient-to-r from-amber-300 to-amber-500 bg-clip-text text-transparent">{NAMA_DESA}</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} className="mt-4 max-w-2xl text-teal-50 sm:text-lg">
              Pelayanan desa dalam satu portal: kependudukan, bantuan sosial, PBB lewat RT, persuratan,
              berita, galeri, dan marketplace UMKM — transparan untuk warga, rapi untuk perangkat desa.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }} className="mt-8 flex flex-wrap gap-3">
              <Link href="/login-warga" className="btn-amber efek-kilau !px-5 !py-3">Masuk Portal Warga</Link>
              <Link href="/marketplace" className="inline-flex items-center rounded-xl border border-white/40 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 active:scale-95">🛍️ Marketplace Desa</Link>
              <Link href="/visi-misi" className="inline-flex items-center rounded-xl border border-white/40 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 active:scale-95">🎯 Visi &amp; Misi</Link>
            </motion.div>
            {profil?.jamLayanan && (
              <p className="mt-6 text-sm text-teal-100">🕗 Jam layanan kantor desa: <strong>{profil.jamLayanan}</strong>{profil.telepon ? <> · ☎ {profil.telepon}</> : null}</p>
            )}
          </div>

          {/* Dashboard insight melayang 3D */}
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.55 }} className="relative">
            <div aria-hidden className="animasi-melayang absolute -top-5 -right-2 z-10 hidden rounded-2xl bg-amber-500 px-4 py-2.5 text-sm font-extrabold text-white shadow-xl sm:block">
              🛍️ {data?.produkTotal ?? produk.length} Produk UMKM
            </div>
            <div aria-hidden className="animasi-melayang-lambat absolute -bottom-5 -left-2 z-10 hidden rounded-2xl bg-white px-4 py-2.5 text-sm font-extrabold text-teal-800 shadow-xl sm:block">
              📰 {data?.beritaTotal ?? berita.length} Berita Desa
            </div>
            <div className="panel-3d rounded-[2rem] bg-white/10 p-5 shadow-2xl ring-1 ring-white/25 backdrop-blur sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-bold">📊 Dashboard Desa Hari Ini</h2>
                <span className="badge bg-emerald-400/25 text-emerald-100">● Insight</span>
              </div>
              {data ? (
                <div className="mt-4 grid grid-cols-2 gap-3 text-center">
                  {[
                    [data.totalPenduduk, "Penduduk Aktif"], [data.totalKk, "Kepala Keluarga"],
                    [data.laki, "Laki-laki"], [data.perempuan, "Perempuan"],
                  ].map(([nilai, label]) => (
                    <div key={label as string} className="rounded-2xl bg-white/10 px-2 py-4 ring-1 ring-white/10">
                      <p className="text-3xl font-extrabold"><Counter nilai={nilai as number} /></p>
                      <p className="mt-0.5 text-xs text-teal-100">{label}</p>
                    </div>
                  ))}
                  <div className="col-span-2 rounded-2xl bg-white/10 px-4 py-3 text-left ring-1 ring-white/10">
                    <div className="flex justify-between text-xs"><span>Realisasi PBB {data.tahunIni}</span><strong>{persenPbb}%</strong></div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/20">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${persenPbb}%` }} transition={{ duration: 1.1 }} className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500" />
                    </div>
                    <p className="mt-1.5 text-xs text-teal-100">{rupiah(data.realisasiPbb)} dari target {rupiah(data.targetPbb)}</p>
                  </div>
                </div>
              ) : <p className="mt-4 text-sm text-teal-100">Memuat statistik desa…</p>}
            </div>
          </motion.div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:space-y-16 sm:py-12">
        {error && <ErrorBox pesan={error} />}

        {/* MENU CEPAT — tiap menu masuk page baru */}
        <section aria-label="Menu utama desa">
          <div className="grid grid-cols-3 gap-3 sm:gap-4 lg:grid-cols-6">
            {MENU_CEPAT.map(([ikon, label, sub, href, gradien], i) => (
              <motion.div key={href} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}>
                <Link href={href} className="kartu-3d group block h-full rounded-3xl border border-slate-200/90 bg-white p-4 text-center shadow-sm sm:p-5">
                  <span aria-hidden className={`animasi-melayang mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${gradien} text-2xl shadow-lg transition group-hover:scale-110 sm:h-16 sm:w-16 sm:text-3xl`} style={{ animationDelay: `${i * 0.35}s` }}>
                    {ikon}
                  </span>
                  <span className="mt-3 block font-extrabold text-emerald-950">{label}</span>
                  <span className="mt-0.5 hidden text-xs text-slate-500 sm:block">{sub}</span>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>

        {/* INSIGHT PER DUSUN */}
        {data?.perDusun && data.perDusun.length > 0 && (
          <section>
            <JudulSection eyebrow="Insight Kependudukan" judul="Penduduk per Dusun" sub="Jumlah warga aktif di tiap dusun Desa Kasomalang Kulon." />
            <div className="grid gap-4 sm:grid-cols-3">
              {data.perDusun.map((d, i) => (
                <motion.div key={d.dusun} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
                  className="kartu-3d rounded-3xl bg-gradient-to-br from-teal-700 to-emerald-900 p-5 text-white shadow-md">
                  <p className="text-sm font-semibold text-teal-100">🏡 {d.dusun}</p>
                  <p className="mt-1 text-4xl font-extrabold"><Counter nilai={d.jumlah} /></p>
                  <p className="text-sm text-teal-100">jiwa terdaftar aktif</p>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* CUPLIKAN LAYANAN */}
        <section>
          <JudulSection eyebrow="Pelayanan" judul="Layanan untuk Warga" sub="Semua bisa diakses dari HP lewat Portal Warga." hrefSemua="/layanan" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {LAYANAN.slice(0, 3).map(([ikon, judul, desc, href, label], i) => (
              <motion.div key={judul} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}
                className="kartu-3d h-full rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm">
                <p className="text-3xl" aria-hidden>{ikon}</p>
                <h3 className="mt-2 font-extrabold text-emerald-950">{judul}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">{desc}</p>
                <Link href={href} className="mt-3 inline-block text-sm font-bold text-teal-700 hover:underline">{label} →</Link>
              </motion.div>
            ))}
          </div>
        </section>

        {/* CUPLIKAN BERITA */}
        <section>
          <JudulSection eyebrow="Kabar Desa" judul="Berita Terbaru" hrefSemua="/berita" />
          {berita.length === 0 ? <p className="text-sm text-slate-500">Belum ada berita diterbitkan.</p> : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {berita.slice(0, 3).map((b, i) => <KartuBerita key={b.id} b={b} delay={i * 0.06} />)}
            </div>
          )}
        </section>

        {/* CUPLIKAN MARKETPLACE */}
        <section>
          <JudulSection eyebrow="Ekonomi Warga" judul="Marketplace Desa" sub="Produk UMKM warga — pesan langsung ke penjual lewat WhatsApp." hrefSemua="/marketplace" />
          {produk.length === 0 ? <p className="text-sm text-slate-500">Belum ada produk disetujui.</p> : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {produk.slice(0, 4).map((p, i) => <KartuProduk key={p.id} p={p} delay={i * 0.05} />)}
            </div>
          )}
        </section>

        {/* TRANSPARANSI + CEK NIK */}
        {data && (
          <section className="grid gap-4 lg:grid-cols-2">
            <Kartu>
              <h2 className="font-extrabold text-emerald-950">💰 Transparansi PBB {data.tahunIni}</h2>
              <p className="mt-2 text-sm text-slate-600">Realisasi <strong>{rupiah(data.realisasiPbb)}</strong> dari target {rupiah(data.targetPbb)} ({persenPbb}%). Pembayaran bisa lewat RT setempat dengan bukti foto, diverifikasi desa.</p>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-200">
                <motion.div initial={{ width: 0 }} whileInView={{ width: `${persenPbb}%` }} viewport={{ once: true }} transition={{ duration: 1 }} className="h-full rounded-full bg-gradient-to-r from-teal-600 to-amber-500" />
              </div>
            </Kartu>
            <Kartu>
              <h2 className="font-extrabold text-emerald-950">🔎 Cek Data Terbatas</h2>
              <p className="mt-1 text-sm text-slate-500">Konfirmasi NIK terdaftar di data desa. NIK selalu ditampilkan tersensor demi privasi.</p>
              <form onSubmit={cekNik} className="mt-3 flex gap-2">
                <input className="input" inputMode="numeric" maxLength={16} placeholder="16 digit NIK" value={nik} onChange={(e) => setNik(e.target.value.replace(/\D/g, ""))} required />
                <button className="btn shrink-0" disabled={cekLoading}>{cekLoading ? "…" : "Cek"}</button>
              </form>
              {cek && <p className="mt-3 rounded-xl bg-teal-50 p-3 text-sm text-teal-900">{cek}</p>}
            </Kartu>
          </section>
        )}

        {/* CUPLIKAN AGENDA */}
        <section>
          <JudulSection eyebrow="Jadwal" judul="Agenda Terdekat" hrefSemua="/agenda" />
          {!data || data.jadwal.length === 0 ? <p className="text-sm text-slate-500">Belum ada agenda terdekat.</p> : (
            <div className="grid gap-4 lg:grid-cols-3">
              {data.jadwal.slice(0, 3).map((j, i) => <KartuAgenda key={j.id} j={j} delay={i * 0.06} />)}
            </div>
          )}
        </section>

        {/* CTA WARGA */}
        <section className="efek-kilau relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-amber-500 to-orange-600 p-6 text-white shadow-xl sm:p-10">
          <div aria-hidden className="animasi-melayang absolute -top-6 right-8 text-7xl opacity-25">📱</div>
          <h2 className="relative text-2xl font-extrabold sm:text-3xl">Warga Kasomalang Kulon? Masuk Portal Warga</h2>
          <p className="relative mt-2 max-w-2xl text-amber-50">
            Lihat data keluarga lengkap dengan NIK tiap anggota, cek &amp; upload bukti PBB, ajukan surat,
            jual produk UMKM, dan laporkan masalah lingkungan — semua dari HP.
          </p>
          <div className="relative mt-6 flex flex-wrap gap-3">
            <Link href="/login-warga" className="rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-orange-700 shadow transition hover:bg-amber-50 active:scale-95">Masuk Portal Warga</Link>
            <Link href="/daftar-warga" className="rounded-xl border border-white/60 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10 active:scale-95">Daftar Akun Warga</Link>
          </div>
        </section>
      </main>
    </HalamanPublik>
  );
}
