"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useInView, animate } from "framer-motion";
import { NavPublik, Kartu, ErrorBox, GambarKonten } from "@/components/ui";
import { rupiah, tanggal, tanggalWaktu, NAMA_DESA, KECAMATAN, KABUPATEN } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Statistik = {
  totalPenduduk: number; totalKk: number; laki: number; perempuan: number;
  tahunIni: number; targetPbb: number; realisasiPbb: number;
  jadwal: { id: number; judulKegiatan: string; kategori: string; tanggalMulai: string; lokasi: string; penanggungJawab?: string }[];
  perDusun?: { dusun: string; jumlah: number }[]; produkTotal?: number; beritaTotal?: number;
};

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

function JudulSection({ eyebrow, judul, sub }: { eyebrow: string; judul: string; sub?: string }) {
  return (
    <div className="mb-5">
      <p className="text-xs font-bold tracking-widest text-teal-700 uppercase">{eyebrow}</p>
      <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-emerald-950">{judul}</h2>
      {sub && <p className="mt-1 max-w-2xl text-sm text-slate-500">{sub}</p>}
    </div>
  );
}

const LAYANAN = [
  ["✉️", "Persuratan Online", "Ajukan SK domisili, usaha, SKTM, dan surat lain dari HP. Statusnya bisa dipantau, nomor surat terbit otomatis.", "/login-warga"],
  ["🧾", "PBB Lewat RT", "Bayar PBB ke RT di lapangan, bukti foto masuk aplikasi, desa memverifikasi. Riwayat lunas per tahun transparan.", "/login-warga"],
  ["🛍️", "Marketplace Desa", "Etalase UMKM warga: hasil tani, makanan, kerajinan, jasa. Beli langsung ke penjual lewat WhatsApp.", "/#marketplace"],
  ["📣", "Laporan Warga", "Lampu jalan mati, jalan rusak, drainase mampet — laporkan dari akun warga, ditanggapi perangkat desa.", "/login-warga"],
  ["👨‍👩‍👧", "Data Keluarga & Bansos", "Lihat anggota KK, bantuan sosial (PKH, BPNT, PBI-KIS), dan ajukan pembaruan data sendiri.", "/login-warga"],
  ["🗓️", "Agenda & Berita Desa", "Musdes, posyandu, kerja bakti, dan pengumuman resmi desa selalu ter-update di portal ini.", "/#berita"],
] as const;

export default function PortalPublik() {
  const [data, setData] = useState<Statistik | null>(null);
  const [konten, setKonten] = useState<any>(null);
  const [error, setError] = useState("");
  const [nik, setNik] = useState("");
  const [cek, setCek] = useState("");
  const [cekLoading, setCekLoading] = useState(false);
  const [katProduk, setKatProduk] = useState("Semua");
  const [cariProduk, setCariProduk] = useState("");

  useEffect(() => {
    fetch("/api/publik/statistik").then(async (r) => {
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Gagal memuat statistik.");
      setData(d);
    }).catch((e) => setError(e.message));
    fetch("/api/publik/konten").then((r) => r.json()).then(setKonten).catch(() => setKonten({}));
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
  const profil = konten?.profil;
  const berita: any[] = konten?.berita ?? [];
  const galeri: any[] = konten?.galeri ?? [];
  const produk: any[] = konten?.produk ?? [];
  const kategoriProduk = ["Semua", ...new Set(produk.map((p) => p.kategori))];
  const produkTampil = produk.filter((p) =>
    (katProduk === "Semua" || p.kategori === katProduk) &&
    (p.namaProduk + p.namaPenjual + p.deskripsi).toLowerCase().includes(cariProduk.toLowerCase()));

  return (
    <div id="beranda">
      <NavPublik />
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-teal-900 to-teal-600 text-white">
        <div aria-hidden className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-amber-400/20 blur-3xl" />
        <div aria-hidden className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-teal-300/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:py-20 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-sm font-semibold tracking-widest text-amber-300 uppercase">
              {KECAMATAN} · {KABUPATEN}
            </motion.p>
            <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
              Selamat datang di {NAMA_DESA}
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} className="mt-4 max-w-2xl text-teal-50">
              Pelayanan desa dalam satu portal: kependudukan, bantuan sosial, PBB lewat RT, persuratan,
              berita, galeri, dan marketplace UMKM — transparan untuk warga, rapi untuk perangkat desa.
            </motion.p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login-warga" className="btn-amber !px-5 !py-3">Masuk Portal Warga</Link>
              <a href="#marketplace" className="inline-flex items-center rounded-xl border border-white/40 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10">🛍️ Marketplace Desa</a>
              <a href="#visi-misi" className="inline-flex items-center rounded-xl border border-white/40 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10">Visi &amp; Misi</a>
            </div>
            {profil?.jamLayanan && (
              <p className="mt-6 text-sm text-teal-100">🕗 Jam layanan kantor desa: <strong>{profil.jamLayanan}</strong>{profil.telepon ? <> · ☎ {profil.telepon}</> : null}</p>
            )}
          </div>
          <div className="lg:col-span-2">
            <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="rounded-3xl bg-white/10 p-5 ring-1 ring-white/25 backdrop-blur">
              <h2 className="font-bold">Dashboard Desa Hari Ini</h2>
              {data ? (
                <div className="mt-4 grid grid-cols-2 gap-3 text-center">
                  {[
                    [data.totalPenduduk, "Penduduk"], [data.totalKk, "Kepala Keluarga"],
                    [data.produkTotal ?? produk.length, "Produk UMKM"], [data.beritaTotal ?? berita.length, "Berita Desa"],
                  ].map(([nilai, label]) => (
                    <div key={label as string} className="rounded-2xl bg-white/10 px-2 py-4">
                      <p className="text-3xl font-extrabold"><Counter nilai={nilai as number} /></p>
                      <p className="mt-0.5 text-xs text-teal-100">{label}</p>
                    </div>
                  ))}
                  <div className="col-span-2 rounded-2xl bg-white/10 px-4 py-3 text-left">
                    <div className="flex justify-between text-xs"><span>Realisasi PBB {data.tahunIni}</span><strong>{persenPbb}%</strong></div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/20">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${persenPbb}%` }} transition={{ duration: 1.1 }} className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500" />
                    </div>
                    <p className="mt-1.5 text-xs text-teal-100">{rupiah(data.realisasiPbb)} dari target {rupiah(data.targetPbb)}</p>
                  </div>
                </div>
              ) : <p className="mt-4 text-sm text-teal-100">Memuat statistik desa…</p>}
            </motion.div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-14 px-4 py-10">
        {error && <ErrorBox pesan={error} />}

        {/* STATISTIK */}
        {data && (
          <section>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                ["👥", "Total Penduduk", data.totalPenduduk], ["🏠", "Kepala Keluarga", data.totalKk],
                ["👨", "Laki-laki", data.laki], ["👩", "Perempuan", data.perempuan],
              ].map(([ikon, label, nilai], i) => (
                <Kartu key={label as string} delay={i * 0.07}>
                  <p className="text-2xl" aria-hidden>{ikon}</p>
                  <p className="mt-1 text-3xl font-extrabold text-teal-800"><Counter nilai={nilai as number} /></p>
                  <p className="mt-1 text-sm text-slate-500">{label}</p>
                </Kartu>
              ))}
            </div>
            {data.perDusun && data.perDusun.length > 0 && (
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {data.perDusun.map((d) => (
                  <div key={d.dusun} className="flex items-center justify-between rounded-2xl border border-teal-100 bg-teal-50/70 px-5 py-4">
                    <span className="font-bold text-emerald-950">{d.dusun}</span>
                    <span className="text-sm text-teal-800"><strong>{d.jumlah.toLocaleString("id-ID")}</strong> jiwa</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* VISI MISI */}
        <section id="visi-misi">
          <JudulSection eyebrow="Profil Desa" judul="Visi & Misi" sub={profil?.sejarah ?? undefined} />
          <div className="grid gap-4 lg:grid-cols-5">
            <div className="rounded-3xl bg-gradient-to-br from-emerald-900 to-teal-700 p-6 text-white lg:col-span-2">
              <p className="text-xs font-bold tracking-widest text-amber-300 uppercase">Visi</p>
              <p className="mt-3 text-lg leading-relaxed font-semibold">{profil?.visi ?? "Visi desa akan ditampilkan di sini setelah diisi admin desa."}</p>
            </div>
            <Kartu>
              <p className="text-xs font-bold tracking-widest text-teal-700 uppercase">Misi</p>
              <div className="mt-3 space-y-2 text-sm leading-relaxed whitespace-pre-line text-slate-700">
                {profil?.misi ?? "Misi desa akan ditampilkan di sini setelah diisi admin desa."}
              </div>
            </Kartu>
            <div className="lg:col-span-5">
              <Kartu>
                <div className="flex flex-wrap gap-5">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-100 text-3xl" aria-hidden>🧑‍💼</div>
                  <div className="min-w-60 flex-1">
                    <h3 className="font-extrabold text-emerald-950">Sambutan Kepala Desa</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{profil?.sambutanKades ?? "Sambutan kepala desa menyusul."}</p>
                    {profil?.namaKades && <p className="mt-2 text-sm font-bold text-teal-800">— {profil.namaKades}</p>}
                  </div>
                </div>
              </Kartu>
            </div>
          </div>
        </section>

        {/* LAYANAN */}
        <section id="layanan">
          <JudulSection eyebrow="Pelayanan" judul="Layanan untuk Warga" sub="Semua bisa diakses dari HP lewat Portal Warga. Belum punya akun? Daftar pakai NIK yang terdaftar di data desa." />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {LAYANAN.map(([ikon, judul, desc, href], i) => (
              <Kartu key={judul} delay={i * 0.05}>
                <p className="text-3xl" aria-hidden>{ikon}</p>
                <h3 className="mt-2 font-extrabold text-emerald-950">{judul}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">{desc}</p>
                <Link href={href} className="mt-3 inline-block text-sm font-bold text-teal-700 hover:underline">Buka layanan →</Link>
              </Kartu>
            ))}
          </div>
        </section>

        {/* BERITA */}
        <section id="berita">
          <JudulSection eyebrow="Kabar Desa" judul="Berita & Pengumuman" />
          {berita.length === 0 ? <p className="text-sm text-slate-500">Belum ada berita diterbitkan.</p> : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {berita.slice(0, 8).map((b, i) => (
                <Kartu key={b.id} delay={i * 0.05}>
                  <GambarKonten src={b.gambarUrl} judul={b.judul} kategori={b.kategori} tinggi="h-32" />
                  <span className="badge mt-3 bg-amber-100 text-amber-800">{b.kategori}</span>
                  <h3 className="mt-2 leading-snug font-extrabold text-emerald-950">{b.judul}</h3>
                  <p className="mt-1 line-clamp-3 text-sm text-slate-500">{b.ringkasan}</p>
                  <p className="mt-2 text-xs text-slate-400">{tanggal(b.createdAt)} · {b.penulis}</p>
                  <Link href={`/berita/${b.id}`} className="mt-2 inline-block text-sm font-bold text-teal-700 hover:underline">Baca selengkapnya →</Link>
                </Kartu>
              ))}
            </div>
          )}
        </section>

        {/* GALERI */}
        <section id="galeri">
          <JudulSection eyebrow="Dokumentasi" judul="Galeri Desa" sub="Kegiatan, fasilitas, dan suasana Desa Kasomalang Kulon." />
          {galeri.length === 0 ? <p className="text-sm text-slate-500">Galeri belum diisi.</p> : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              {galeri.slice(0, 9).map((g, i) => (
                <motion.figure key={g.id} initial={{ opacity: 0, scale: 0.97 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} className="card !p-3">
                  <GambarKonten src={g.gambarUrl} judul={g.judul} kategori={g.kategori} tinggi="h-36 sm:h-44" />
                  <figcaption className="px-1 pt-3 pb-1">
                    <p className="font-bold text-emerald-950">{g.judul}</p>
                    {g.deskripsi && <p className="mt-0.5 text-sm text-slate-500">{g.deskripsi}</p>}
                  </figcaption>
                </motion.figure>
              ))}
            </div>
          )}
        </section>

        {/* MARKETPLACE */}
        <section id="marketplace">
          <JudulSection eyebrow="Ekonomi Warga" judul="Marketplace Desa" sub="Produk UMKM warga Kasomalang Kulon. Klik tombol WhatsApp untuk pesan langsung ke penjual. Warga yang mau berjualan: masuk Portal Warga → menu Toko." />
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {kategoriProduk.map((k) => (
              <button key={k} onClick={() => setKatProduk(k)} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${katProduk === k ? "bg-teal-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-teal-50"}`}>{k}</button>
            ))}
            <input className="input ml-auto max-w-56" placeholder="Cari produk / penjual…" value={cariProduk} onChange={(e) => setCariProduk(e.target.value)} />
          </div>
          {produkTampil.length === 0 ? <p className="text-sm text-slate-500">Tidak ada produk cocok. Coba kata kunci lain.</p> : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {produkTampil.map((p, i) => {
                const wa = String(p.noWa).replace(/^0/, "62").replace(/\D/g, "");
                return (
                  <Kartu key={p.id} delay={i * 0.04}>
                    <GambarKonten src={p.gambarUrl} judul={p.namaProduk} kategori={p.kategori} tinggi="h-32" />
                    <span className="badge mt-3 bg-teal-100 text-teal-800">{p.kategori}</span>
                    <h3 className="mt-2 leading-snug font-extrabold text-emerald-950">{p.namaProduk}</h3>
                    <p className="mt-1 text-lg font-extrabold text-amber-700">{rupiah(p.harga)}<span className="text-xs font-medium text-slate-400"> /{p.satuan}</span></p>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-500">{p.deskripsi}</p>
                    <p className="mt-2 text-xs text-slate-400">👤 {p.namaPenjual} · {p.dusun} RT {p.rt}/RW {p.rw}{p.stok != null ? ` · stok ${p.stok}` : ""}</p>
                    <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`Halo, saya lihat produk "${p.namaProduk}" di Marketplace Desa Kasomalang Kulon. Masih tersedia?`)}`} target="_blank" rel="noreferrer" className="btn mt-3 w-full !py-2 text-[13px]">
                      💬 Pesan via WhatsApp
                    </a>
                  </Kartu>
                );
              })}
            </div>
          )}
        </section>

        {/* TRANSPARANSI + CEK NIK */}
        {data && (
          <section className="grid gap-4 lg:grid-cols-2">
            <Kartu>
              <h2 className="font-extrabold text-emerald-950">Transparansi PBB {data.tahunIni}</h2>
              <p className="mt-2 text-sm text-slate-600">Realisasi <strong>{rupiah(data.realisasiPbb)}</strong> dari target {rupiah(data.targetPbb)} ({persenPbb}%). Pembayaran bisa lewat RT setempat dengan bukti foto, diverifikasi desa.</p>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-200">
                <motion.div initial={{ width: 0 }} whileInView={{ width: `${persenPbb}%` }} viewport={{ once: true }} transition={{ duration: 1 }} className="h-full rounded-full bg-gradient-to-r from-teal-600 to-amber-500" />
              </div>
            </Kartu>
            <Kartu>
              <h2 className="font-extrabold text-emerald-950">Cek Data Terbatas</h2>
              <p className="mt-1 text-sm text-slate-500">Konfirmasi NIK terdaftar di data desa. NIK selalu ditampilkan tersensor demi privasi.</p>
              <form onSubmit={cekNik} className="mt-3 flex gap-2">
                <input className="input" inputMode="numeric" maxLength={16} placeholder="16 digit NIK" value={nik} onChange={(e) => setNik(e.target.value.replace(/\D/g, ""))} required />
                <button className="btn shrink-0" disabled={cekLoading}>{cekLoading ? "…" : "Cek"}</button>
              </form>
              {cek && <p className="mt-3 rounded-xl bg-teal-50 p-3 text-sm text-teal-900">{cek}</p>}
            </Kartu>
          </section>
        )}

        {/* AGENDA */}
        <section id="agenda">
          <JudulSection eyebrow="Jadwal" judul="Agenda Desa Terdekat" />
          {!data || data.jadwal.length === 0 ? <p className="text-sm text-slate-500">Belum ada agenda terdekat.</p> : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.jadwal.map((j, i) => (
                <Kartu key={j.id} delay={i * 0.06}>
                  <span className="badge bg-amber-100 text-amber-800">{j.kategori.replaceAll("_", " ")}</span>
                  <h3 className="mt-2 font-extrabold text-emerald-950">{j.judulKegiatan}</h3>
                  <p className="mt-1 text-sm text-slate-500">🗓️ {tanggalWaktu(j.tanggalMulai)}</p>
                  <p className="text-sm text-slate-500">📍 {j.lokasi}{j.penanggungJawab ? ` · ${j.penanggungJawab}` : ""}</p>
                </Kartu>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="bg-emerald-950 text-emerald-100">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
          <div>
            <p className="font-extrabold text-white">Smart Village Portal</p>
            <p className="mt-2 text-sm text-emerald-200">{profil?.alamatKantor ?? `${NAMA_DESA}, ${KECAMATAN}, ${KABUPATEN}`}</p>
            {profil?.telepon && <p className="mt-1 text-sm">☎ {profil.telepon}</p>}
            {profil?.email && <p className="text-sm">✉️ {profil.email}</p>}
            {profil?.jamLayanan && <p className="text-sm">🕗 {profil.jamLayanan}</p>}
          </div>
          <div>
            <p className="font-bold text-white">Tautan Cepat</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              <li><a className="hover:underline" href="#visi-misi">Visi &amp; Misi</a></li>
              <li><a className="hover:underline" href="#berita">Berita Desa</a></li>
              <li><a className="hover:underline" href="#marketplace">Marketplace Desa</a></li>
              <li><Link className="hover:underline" href="/dokumen-contoh">Contoh Dokumen Desa</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-bold text-white">Masuk</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              <li><Link className="hover:underline" href="/login-warga">Portal Warga</Link></li>
              <li><Link className="hover:underline" href="/daftar-warga">Daftar Akun Warga</Link></li>
              <li><Link className="hover:underline" href="/login-admin">Perangkat Desa (RT/RW/Kadus/Admin)</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-emerald-900 py-4 text-center text-xs text-emerald-300">
          Smart Village Portal · {NAMA_DESA} · {KECAMATAN} · {KABUPATEN}
        </div>
      </footer>
    </div>
  );
}
