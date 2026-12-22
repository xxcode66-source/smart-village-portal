"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useInView, animate, AnimatePresence } from "framer-motion";
import { NavPublik, Kartu, GambarKonten, ModalGambarZoom, api, StatusBadge } from "@/components/ui";
import { PetaPin, type Pin } from "@/components/peta";
import { rupiah, tanggal, tanggalWaktu, NAMA_DESA, KECAMATAN, KABUPATEN } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */

export type Statistik = {
  totalPenduduk: number; totalKk: number; laki: number; perempuan: number;
  tahunIni: number; targetPbb: number; realisasiPbb: number;
  jadwal: any[]; perDusun?: { dusun: string; jumlah: number }[];
  produkTotal?: number; beritaTotal?: number;
};

/** Ambil konten + statistik publik sekali pakai untuk semua halaman publik. */
export function usePublik() {
  const [statistik, setStatistik] = useState<Statistik | null>(null);
  const [konten, setKonten] = useState<any>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/publik/statistik").then(async (r) => {
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Gagal memuat statistik.");
      setStatistik(d);
    }).catch((e) => setError(e.message));
    fetch("/api/publik/konten").then((r) => r.json()).then(setKonten).catch(() => setKonten({}));
  }, []);
  return { statistik, konten, error };
}

export function Counter({ nilai }: { nilai: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const terlihat = useInView(ref, { once: true });
  useEffect(() => {
    if (!terlihat || !ref.current) return;
    const kontrol = animate(0, nilai, {
      duration: 1.2,
      onUpdate: (v) => { if (ref.current) ref.current.textContent = Math.round(v).toLocaleString("id-ID"); },
    });
    return () => kontrol.stop();
  }, [terlihat, nilai]);
  return <span ref={ref}>0</span>;
}

/** Kerangka halaman publik: nav atas + ruang untuk bottom nav HP + footer. */
export function HalamanPublik({ children, profil }: { children: React.ReactNode; profil?: any }) {
  return (
    <div className="min-h-screen">
      <NavPublik />
      {children}
      <FooterPublik profil={profil} />
      {/* ruang kosong agar konten tidak tertutup bottom nav di HP */}
      <div aria-hidden className="h-20 lg:hidden" />
    </div>
  );
}

/** Kepala halaman (hero kecil) dengan ornamen 3D melayang. */
export function KepalaHalaman({ eyebrow, judul, sub, ikon }: { eyebrow: string; judul: string; sub?: string; ikon: string }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-teal-900 to-teal-600 text-white">
      <div aria-hidden className="pola-grid absolute inset-0 opacity-20" />
      <div aria-hidden className="animasi-melayang absolute -top-10 right-[8%] hidden h-28 w-28 rounded-[2rem] bg-amber-400/25 blur-[1px] sm:block" style={{ transform: "rotate(18deg)" }} />
      <div aria-hidden className="animasi-melayang-lambat absolute right-[22%] -bottom-14 hidden h-32 w-32 rounded-full bg-teal-300/25 blur-md sm:block" />
      <div className="relative mx-auto max-w-7xl px-4 py-10 sm:py-14">
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-xs font-bold tracking-widest text-amber-300 uppercase">
          {eyebrow} · {NAMA_DESA}
        </motion.p>
        <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.07 }} className="mt-2 flex items-center gap-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
          <span aria-hidden className="animasi-melayang flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-2xl ring-1 ring-white/30 backdrop-blur sm:h-14 sm:w-14 sm:text-3xl">{ikon}</span>
          {judul}
        </motion.h1>
        {sub && <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }} className="mt-3 max-w-2xl text-sm leading-relaxed text-teal-50 sm:text-base">{sub}</motion.p>}
      </div>
    </section>
  );
}

export function JudulSection({ eyebrow, judul, sub, hrefSemua }: { eyebrow: string; judul: string; sub?: string; hrefSemua?: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-bold tracking-widest text-teal-700 uppercase">{eyebrow}</p>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-emerald-950 sm:text-[28px]">{judul}</h2>
        {sub && <p className="mt-1 max-w-2xl text-sm text-slate-500">{sub}</p>}
      </div>
      {hrefSemua && (
        <Link href={hrefSemua} className="shrink-0 rounded-full bg-teal-700 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 active:scale-95">
          Lihat Semua →
        </Link>
      )}
    </div>
  );
}

export const LAYANAN = [
  ["✉️", "Persuratan Online", "Ajukan SK domisili, usaha, SKTM, dan surat lain dari HP. Statusnya bisa dipantau, nomor surat terbit otomatis.", "/login-warga", "Masuk Portal Warga"],
  ["🧾", "PBB Lewat RT", "Bayar PBB ke RT di lapangan, bukti foto masuk aplikasi, desa memverifikasi. Riwayat lunas per tahun transparan.", "/login-warga", "Cek PBB Saya"],
  ["🛍️", "Marketplace Desa", "Etalase UMKM warga: hasil tani, makanan, kerajinan, jasa. Beli langsung ke penjual lewat WhatsApp.", "/marketplace", "Belanja Produk Desa"],
  ["📣", "Laporan Warga", "Lampu jalan mati, jalan rusak, drainase mampet — laporkan dari akun warga, ditanggapi perangkat desa.", "/login-warga", "Buat Laporan"],
  ["👨‍👩‍👧", "Data Keluarga & Bansos", "Lihat anggota KK lengkap dengan NIK tiap anggota, bantuan sosial (PKH, BPNT, PBI-KIS), dan ajukan pembaruan data.", "/login-warga", "Lihat Data Keluarga"],
  ["🗓️", "Agenda & Berita Desa", "Musdes, posyandu, kerja bakti, dan pengumuman resmi desa selalu ter-update di portal ini.", "/agenda", "Lihat Agenda"],
  ["🛵", "Ojek & Antar Desa", "Antar orang, antar barang, titip belanja — driver warga sendiri yang di-acc desa, tarif tetap per zona, bayar langsung ke driver.", "/ojek", "Pesan Ojek Desa"],
  ["🔎", "Cek Status & QR Surat", "Pantau pengajuan surat/laporan/order tanpa login pakai kode tiket + NIK, dan verifikasi keaslian surat lewat QR.", "/cek-status", "Cek Status Pengajuan"],
  ["🏛️", "Struktur Organisasi", "Kenali kepala desa, sekdes, kaur/kasi, kadus, ketua RW dan RT wilayah Anda, lengkap dengan foto perangkat.", "/struktur-organisasi", "Lihat Perangkat Desa"],
] as const;

export function KartuBerita({ b, delay = 0, besar = false }: { b: any; delay?: number; besar?: boolean }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }}
      transition={{ delay, duration: 0.35 }}
      className="kartu-3d group relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm transition hover:shadow-md focus-within:ring-2 focus-within:ring-teal-600"
    >
      <div className="overflow-hidden [&_img]:transition [&_img]:duration-300 group-hover:[&_img]:scale-[1.03]">
        <GambarKonten src={b.gambarUrl} judul={b.judul} kategori={b.kategori} tinggi={besar ? "h-56 sm:h-72" : "h-36 sm:h-40"} />
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge bg-amber-100 text-amber-800">{b.kategori}</span>
          <time className="text-xs text-slate-400" dateTime={b.createdAt}>{tanggal(b.createdAt)}</time>
        </div>
        <h3 className={`mt-2 leading-snug font-extrabold text-emerald-950 transition group-hover:text-teal-700 ${besar ? "text-2xl" : "text-[17px]"}`}>
          {/* Tautan membentang: seluruh kartu bisa diklik/diketuk, tetap satu tautan untuk pembaca layar */}
          <Link href={`/berita/${b.id}`} className="after:absolute after:inset-0 after:content-[''] focus:outline-none">{b.judul}</Link>
        </h3>
        <p className={`mt-1.5 text-sm leading-relaxed text-slate-500 ${besar ? "line-clamp-3" : "line-clamp-2"}`}>{b.ringkasan}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <p className="min-w-0 truncate text-xs text-slate-400">✍️ {b.penulis}</p>
          <span className="shrink-0 text-sm font-extrabold text-teal-700" aria-hidden>Baca selengkapnya →</span>
        </div>
      </div>
    </motion.article>
  );
}


/** v13: checkout marketplace dengan delivery driver desa.
 * Pembeli isi alamat + pin antar -> pesanan masuk toko -> toko tekan
 * Siap Diambil -> sistem menawarkan bergilir ke driver online. */
export function CheckoutDelivery({ p }: { p: any }) {
  const [buka, setBuka] = useState(false);
  const [tarif, setTarif] = useState<any[]>([]);
  const [form, setForm] = useState({ qty: 1, alamatAntar: "", zona: "", noWaPemesan: "", catatan: "" });
  const [pinAntar, setPinAntar] = useState<Pin>(null);
  const [pesan, setPesan] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const kunciRef = useRef<string>("");

  useEffect(() => {
    if (!buka || tarif.length) return;
    fetch("/api/ojek").then((r) => r.json()).then((d) => {
      setTarif(d.tarif ?? []);
      setForm((f) => ({ ...f, zona: f.zona || d.tarif?.[0]?.zona || "" }));
    }).catch(() => setTarif([]));
  }, [buka, tarif.length]);

  const zonaDipilih = tarif.find((t) => t.zona === form.zona);
  const totalBarang = p.harga * form.qty;

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    if (mengirim) return;
    setMengirim(true);
    setPesan("");
    if (!kunciRef.current)
      kunciRef.current = `mkt-${p.id}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    try {
      const hasil = await api<any>("/api/marketplace/order", {
        method: "POST",
        body: JSON.stringify({
          produkId: p.id, qty: form.qty, alamatAntar: form.alamatAntar, zona: form.zona,
          noWaPemesan: form.noWaPemesan, catatan: form.catatan,
          latAntar: pinAntar?.lat, lngAntar: pinAntar?.lng,
          kunciIdempoten: kunciRef.current,
        }),
      });
      kunciRef.current = "";
      setPesan(`✅ Pesanan ${hasil.order.kodeTiket} masuk ke toko ${p.namaPenjual}. Begitu toko menekan "Siap Diambil", driver online ditawari bergilir untuk mengambil & mengantar ke Anda. Pantau di bagian Pesanan Delivery di halaman Marketplace.`);
    } catch (err) {
      setPesan(err instanceof Error ? err.message : "Gagal membuat pesanan.");
    } finally {
      setMengirim(false);
    }
  }

  if (!buka) {
    return (
      <button type="button" onClick={() => setBuka(true)}
        className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 px-5 py-4 text-base font-extrabold text-white shadow-md transition hover:shadow-lg active:scale-[0.98]">
        🛵 Pesan + Diantar Driver Desa
      </button>
    );
  }
  return (
    <form onSubmit={kirim} className="rounded-2xl bg-orange-50 p-4 ring-1 ring-orange-100">
      <p className="font-extrabold text-emerald-950">🛵 Checkout Delivery — {p.namaProduk}</p>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">
        Driver desa mengambil barang di toko <strong>{p.namaPenjual}</strong> lalu mengantar ke rumah Anda.
        Bayar tunai: harga barang ke toko/driver + ongkir ke driver. Perlu login Portal Warga.
      </p>
      <div className="mt-3 grid gap-3">
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Jumlah</label>
            <input className="input" type="number" min={1} max={p.stok ?? 99} required value={form.qty}
              onChange={(e) => setForm({ ...form, qty: Math.max(1, Number(e.target.value) || 1) })} /></div>
          <div><label className="label">Zona Ongkir *</label>
            <select className="input" value={form.zona} onChange={(e) => setForm({ ...form, zona: e.target.value })}>
              {tarif.map((t) => <option key={t.zona} value={t.zona}>{t.label} — {rupiah(t.nominal)}</option>)}
            </select></div>
        </div>
        <div><label className="label">Alamat Antar + Patokan *</label>
          <textarea className="input" rows={2} required placeholder="mis. Rumah saya Dusun 2 RT 001/RW 003, sebelah musholla, pagar hijau"
            value={form.alamatAntar} onChange={(e) => setForm({ ...form, alamatAntar: e.target.value })} /></div>
        <div>
          <p className="label">Pin Titik Antar di Peta (disarankan)</p>
          <PetaPin pin={pinAntar} onPin={setPinAntar} editable label="Peta pin titik antar pembeli" tinggi="h-48" />
        </div>
        <div><label className="label">No. WA Saya *</label>
          <input className="input" required inputMode="tel" placeholder="08…"
            value={form.noWaPemesan} onChange={(e) => setForm({ ...form, noWaPemesan: e.target.value })} /></div>
        <div><label className="label">Catatan (opsional)</label>
          <input className="input" placeholder="mis. pedas sedang, tanpa bawang"
            value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })} /></div>
      </div>
      <dl className="mt-3 space-y-1 rounded-xl bg-white p-3.5 text-sm ring-1 ring-orange-100">
        <div className="flex justify-between"><dt className="text-slate-500">Barang {form.qty}× {rupiah(p.harga)}</dt><dd className="font-bold">{rupiah(totalBarang)}</dd></div>
        <div className="flex justify-between"><dt className="text-slate-500">Ongkir driver</dt><dd className="font-bold">{zonaDipilih ? rupiah(zonaDipilih.nominal) : "—"}</dd></div>
        <div className="flex justify-between border-t border-slate-100 pt-1.5"><dt className="font-extrabold text-emerald-950">Total bayar tunai</dt>
          <dd className="text-lg font-extrabold text-orange-600">{rupiah(totalBarang + (zonaDipilih?.nominal ?? 0))}</dd></div>
      </dl>
      {pesan && <p role="status" className="mt-3 rounded-xl bg-white px-3.5 py-3 text-sm leading-relaxed font-semibold text-teal-900 ring-1 ring-teal-100">{pesan}</p>}
      <div className="mt-3 flex gap-2">
        <button disabled={mengirim} className="btn-amber flex-1 !py-3.5 disabled:opacity-50">
          {mengirim ? "Mengirim pesanan…" : "🛵 Buat Pesanan Delivery"}
        </button>
        <button type="button" onClick={() => setBuka(false)} className="btn-ghost">Batal</button>
      </div>
    </form>
  );
}

/** v13: pesanan delivery saya (pembeli) + pesanan masuk (penjual). */
export function PanelPesananDelivery() {
  const [data, setData] = useState<any>(null);
  const [pesan, setPesan] = useState("");
  const muat = async () => {
    try { setData(await api<any>("/api/marketplace/order")); } catch { setData(null); }
  };
  useEffect(() => { muat(); }, []);
  if (!data?.loginWarga) return null;
  const saya: any[] = data.pesananSaya ?? [];
  const masuk: any[] = data.pesananMasuk ?? [];
  if (!saya.length && !masuk.length) return null;

  async function aksi(id: number, aksi: string, sukses: string) {
    setPesan("");
    try {
      await api("/api/marketplace/order", { method: "PATCH", body: JSON.stringify({ id, aksi }) });
      setPesan(sukses);
    } catch (err) {
      setPesan(err instanceof Error ? err.message : "Gagal.");
    }
    await muat();
  }
  const kartu = (o: any, peran: "pembeli" | "penjual") => (
    <li key={o.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-extrabold text-emerald-950">🧺 {o.ringkasanItem ?? "Pesanan marketplace"}
            <span className="ml-2 font-mono text-xs font-bold text-slate-500">{o.kodeTiket}</span></p>
          <p className="mt-1 text-sm text-slate-600">🏪 {o.titikJemput}</p>
          <p className="text-sm text-slate-600">🏠 Antar ke: {o.tujuan}</p>
          {peran === "penjual" && <p className="text-sm text-slate-600">🧍 Pembeli: {o.namaPemesan}</p>}
          {o.driver && <p className="mt-1 text-sm font-semibold text-teal-800">🛵 Driver: {o.driver.nama} · {o.driver.motor} · {o.driver.platNomor}</p>}
          {o.status === "MENUNGGU_TOKO" && peran === "pembeli" && (
            <p className="mt-1 text-sm text-amber-800">Menunggu toko menyiapkan &amp; menekan Siap Diambil — setelah itu driver ditawari otomatis.</p>
          )}
          {o.status === "MENCARI_DRIVER" && (
            <p className="mt-1 text-sm text-sky-800">Sedang ditawarkan bergilir ke driver online (anti-rebutan).</p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <StatusBadge status={o.status} />
          <p className="mt-1 font-extrabold text-orange-600">{rupiah(o.tarif)}</p>
          <p className="text-[11px] text-slate-400">ongkir driver</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {peran === "penjual" && o.status === "MENUNGGU_TOKO" && (
          <button type="button" onClick={() => aksi(o.id, "SIAP", "Siap! Sistem langsung menawarkan pesanan ini bergilir ke driver online.")}
            className="min-h-11 rounded-xl bg-[#1faa55] px-4 py-2.5 text-sm font-extrabold text-white transition active:scale-95">
            ✅ Siap Diambil — Panggil Driver
          </button>
        )}
        {peran === "penjual" && ["MENUNGGU_TOKO", "MENCARI_DRIVER"].includes(o.status) && (
          <button type="button" onClick={() => aksi(o.id, "BATAL_TOKO", "Pesanan dibatalkan toko.")}
            className="min-h-11 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 ring-1 ring-red-100 transition active:scale-95">
            Batalkan (stok habis)
          </button>
        )}
        {peran === "pembeli" && ["MENUNGGU_TOKO", "MENCARI_DRIVER"].includes(o.status) && (
          <button type="button" onClick={() => aksi(o.id, "BATAL_PEMBELI", "Pesanan delivery dibatalkan.")}
            className="min-h-11 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 ring-1 ring-red-100 transition active:scale-95">
            ✕ Batalkan Pesanan
          </button>
        )}
      </div>
    </li>
  );
  return (
    <section className="mt-10">
      <JudulSection eyebrow="Delivery Driver Desa" judul="Pesanan Delivery" sub="Pesanan marketplace yang diantar driver desa — statusnya bergerak sendiri: menunggu toko siap, ditawarkan bergilir ke driver, diantar, selesai." />
      {pesan && <p role="status" className="mb-3 rounded-xl bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900 ring-1 ring-teal-100">{pesan}</p>}
      {masuk.length > 0 && (
        <>
          <h3 className="mb-2 font-extrabold text-emerald-950">🏪 Pesanan Masuk ke Toko Saya</h3>
          <ul className="mb-6 space-y-3">{masuk.map((o) => kartu(o, "penjual"))}</ul>
        </>
      )}
      {saya.length > 0 && (
        <>
          <h3 className="mb-2 font-extrabold text-emerald-950">🧾 Pesanan Delivery Saya</h3>
          <ul className="space-y-3">{saya.map((o) => kartu(o, "pembeli"))}</ul>
        </>
      )}
    </section>
  );
}

export function KartuProduk({ p, delay = 0 }: { p: any; delay?: number }) {
  const [detail, setDetail] = useState(false);
  const [zoomGambar, setZoomGambar] = useState(false);
  const wa = String(p.noWa).replace(/^0/, "62").replace(/\D/g, "");
  const linkWa = `https://wa.me/${wa}?text=${encodeURIComponent(`Halo, saya lihat produk "${p.namaProduk}" (${rupiah(p.harga)}/${p.satuan}) di Marketplace ${NAMA_DESA}. Masih tersedia?`)}`;

  useEffect(() => {
    if (!detail) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setDetail(false); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [detail]);

  return (
    <>
      <motion.article
        initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-30px" }}
        transition={{ delay, duration: 0.3 }}
        onClick={() => setDetail(true)}
        className="kartu-3d group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm"
        title="Klik untuk detail produk"
      >
        <div className="relative">
          <GambarKonten src={p.gambarUrl} judul={p.namaProduk} kategori={p.kategori} tinggi="h-32 sm:h-44" />
          <span className="badge absolute top-2 left-2 bg-white/95 text-teal-800 shadow-sm">{p.kategori}</span>
          {p.stok != null && p.stok <= 5 && <span className="badge absolute top-2 right-2 bg-red-600 text-white shadow-sm">Stok {p.stok}</span>}
          <span className="badge absolute right-2 bottom-2 bg-black/55 text-white opacity-0 transition group-hover:opacity-100">🔍 Detail</span>
        </div>
        <div className="flex flex-1 flex-col p-3 sm:p-4">
          <h3 className="line-clamp-2 min-h-10 leading-snug font-bold text-emerald-950">{p.namaProduk}</h3>
          <p className="mt-1 text-lg font-extrabold text-orange-600 sm:text-xl">
            {rupiah(p.harga)}<span className="text-xs font-medium text-slate-400"> /{p.satuan}</span>
          </p>
          <p className="mt-1 line-clamp-2 hidden text-sm text-slate-500 sm:block">{p.deskripsi}</p>
          <p className="mt-2 text-xs text-slate-400">🏪 {p.namaPenjual}</p>
          <p className="text-xs text-slate-400">📍 {p.dusun} RT {p.rt}/RW {p.rw}{p.stok != null ? ` · stok ${p.stok}` : ""}</p>
          <a
            href={linkWa}
            target="_blank" rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="mt-auto inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1faa55] px-3 py-3 text-sm font-extrabold text-white shadow-md ring-1 ring-green-700/30 transition hover:bg-[#178a44] active:scale-[0.97]"
            style={{ marginTop: "auto" }}
            aria-label={`Chat WhatsApp penjual ${p.namaPenjual}`}
          >
            <span aria-hidden className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-sm">💬</span>
            Chat WA Penjual
          </a>
        </div>
      </motion.article>

      {/* Modal detail produk: klik gambar di dalamnya untuk zoom */}
      <AnimatePresence>
        {detail && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={() => setDetail(false)} role="dialog" aria-modal="true" aria-label={p.namaProduk}>
            <motion.div initial={{ y: 40, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 24, opacity: 0 }}
              className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
              onClick={(e) => e.stopPropagation()}>
              <div className="relative">
                <button type="button" onClick={() => setZoomGambar(true)} className="block w-full cursor-zoom-in"
                  title="Klik gambar untuk zoom">
                  <GambarKonten src={p.gambarUrl} judul={p.namaProduk} kategori={p.kategori} tinggi="h-64 sm:h-80" />
                </button>
                <span className="badge absolute top-3 left-3 bg-white/95 text-teal-800 shadow-sm">{p.kategori}</span>
                {p.stok != null && p.stok <= 5 && <span className="badge absolute top-3 right-14 bg-red-600 text-white shadow-sm">Stok tinggal {p.stok}</span>}
                <button type="button" aria-label="Tutup detail produk" onClick={() => setDetail(false)}
                  className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white font-bold text-slate-900 shadow transition active:scale-95">✕</button>
                <span className="badge absolute right-3 bottom-3 bg-black/55 text-white">🔍 Klik gambar untuk zoom</span>
              </div>
              <div className="p-5 sm:p-6">
                <h3 className="text-xl leading-snug font-extrabold text-emerald-950 sm:text-2xl">{p.namaProduk}</h3>
                <p className="mt-2 text-3xl font-extrabold text-orange-600">
                  {rupiah(p.harga)}<span className="text-sm font-medium text-slate-400"> /{p.satuan}</span>
                </p>
                <p className="mt-3 leading-relaxed whitespace-pre-line text-slate-600">{p.deskripsi}</p>
                <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-100">
                    <dt className="text-xs font-bold tracking-wide text-slate-500 uppercase">Penjual</dt>
                    <dd className="mt-0.5 font-bold text-emerald-950">🏪 {p.namaPenjual}</dd>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-100">
                    <dt className="text-xs font-bold tracking-wide text-slate-500 uppercase">Lokasi</dt>
                    <dd className="mt-0.5 font-bold text-emerald-950">📍 {p.dusun} RT {p.rt}/RW {p.rw}</dd>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-100">
                    <dt className="text-xs font-bold tracking-wide text-slate-500 uppercase">Stok</dt>
                    <dd className="mt-0.5 font-bold text-emerald-950">{p.stok != null ? `${p.stok} ${p.satuan}` : "Tanya penjual"}</dd>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-100">
                    <dt className="text-xs font-bold tracking-wide text-slate-500 uppercase">Kategori</dt>
                    <dd className="mt-0.5 font-bold text-emerald-950">{p.kategori}</dd>
                  </div>
                </dl>
                <div className="mt-6">
                  <CheckoutDelivery p={p} />
                </div>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <a href={linkWa} target="_blank" rel="noreferrer"
                    className="inline-flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#1faa55] px-5 py-4 text-base font-extrabold text-white shadow-md ring-1 ring-green-700/30 transition hover:bg-[#178a44] active:scale-[0.98]">
                    💬 Chat WA Penjual — Pesan Sekarang
                  </a>
                  <button type="button" onClick={() => setZoomGambar(true)} className="btn-ghost !rounded-2xl !px-5 !py-3.5">
                    🔍 Zoom Gambar
                  </button>
                </div>
                <p className="mt-3 text-center text-xs text-slate-400">Ambil sendiri/chat WA langsung ke penjual, atau pesan delivery di atas — driver desa yang mengambil di toko dan mengantar ke rumah Anda.</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {zoomGambar && (
        <ModalGambarZoom
          src={p.gambarUrl}
          judul={p.namaProduk}
          kategori={p.kategori}
          keterangan={`${rupiah(p.harga)}/${p.satuan} · ${p.namaPenjual} · ${p.dusun} RT ${p.rt}/RW ${p.rw}`}
          onClose={() => setZoomGambar(false)}
        />
      )}
    </>
  );
}

export function KartuAgenda({ j, delay = 0 }: { j: any; delay?: number }) {
  const tgl = new Date(j.tanggalMulai);
  const hari = new Intl.DateTimeFormat("id-ID", { day: "2-digit" }).format(tgl);
  const bulan = new Intl.DateTimeFormat("id-ID", { month: "short" }).format(tgl);
  const namaHari = new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(tgl);
  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-30px" }}
      transition={{ delay, duration: 0.3 }}
      className="kartu-3d flex h-full gap-4 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex h-fit w-16 shrink-0 flex-col items-center rounded-2xl bg-gradient-to-b from-teal-700 to-emerald-900 px-2 py-3 text-white shadow-md">
        <span className="text-2xl leading-none font-extrabold">{hari}</span>
        <span className="mt-1 text-xs font-bold tracking-widest uppercase">{bulan}</span>
        <span className="mt-0.5 text-[10px] text-teal-200">{namaHari}</span>
      </div>
      <div className="min-w-0">
        <span className="badge bg-amber-100 text-amber-800">{String(j.kategori).replaceAll("_", " ")}</span>
        <h3 className="mt-1.5 leading-snug font-extrabold text-emerald-950">{j.judulKegiatan}</h3>
        <p className="mt-1 text-sm text-slate-500">🕗 {tanggalWaktu(j.tanggalMulai)}</p>
        <p className="text-sm text-slate-500">📍 {j.lokasi}{j.penanggungJawab ? ` · ${j.penanggungJawab}` : ""}</p>
        {j.deskripsi && <p className="mt-1.5 line-clamp-2 text-sm text-slate-500">{j.deskripsi}</p>}
      </div>
    </motion.article>
  );
}

export function Kosong({ ikon, judul, sub }: { ikon: string; judul: string; sub?: string }) {
  return (
    <Kartu>
      <div className="py-8 text-center">
        <p className="animasi-melayang text-5xl" aria-hidden>{ikon}</p>
        <p className="mt-3 font-extrabold text-emerald-950">{judul}</p>
        {sub && <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{sub}</p>}
      </div>
    </Kartu>
  );
}

export function FooterPublik({ profil }: { profil?: any }) {
  return (
    <footer className="bg-emerald-950 text-emerald-100">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-extrabold text-white">Smart Village Portal</p>
          <p className="mt-2 text-sm text-emerald-200">{profil?.alamatKantor ?? `${NAMA_DESA}, ${KECAMATAN}, ${KABUPATEN}`}</p>
          {profil?.telepon && <p className="mt-1 text-sm">☎ {profil.telepon}</p>}
          {profil?.email && <p className="text-sm">✉️ {profil.email}</p>}
          {profil?.jamLayanan && <p className="text-sm">🕗 {profil.jamLayanan}</p>}
        </div>
        <div>
          <p className="font-bold text-white">Jelajahi Desa</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            <li><Link className="hover:underline" href="/visi-misi">Visi &amp; Misi</Link></li>
            <li><Link className="hover:underline" href="/berita">Berita Desa</Link></li>
            <li><Link className="hover:underline" href="/galeri">Galeri Desa</Link></li>
            <li><Link className="hover:underline" href="/agenda">Agenda Desa</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-bold text-white">Layanan &amp; Ekonomi</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            <li><Link className="hover:underline" href="/layanan">Layanan Warga</Link></li>
            <li><Link className="hover:underline" href="/marketplace">Marketplace Desa</Link></li>
            <li><Link className="hover:underline" href="/ojek">Ojek &amp; Antar Desa</Link></li>
            <li><Link className="hover:underline" href="/driver">Dashboard Driver</Link></li>
            <li><Link className="hover:underline" href="/cek-status">Cek Status Pengajuan</Link></li>
            <li><Link className="hover:underline" href="/struktur-organisasi">Struktur Organisasi</Link></li>
            <li><Link className="hover:underline" href="/dokumen-contoh">Contoh Dokumen Desa</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-bold text-white">Masuk</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            <li><Link className="hover:underline" href="/login-warga">Portal Warga</Link></li>
            <li><Link className="hover:underline" href="/daftar-warga">Daftar Akun Warga</Link></li>
            <li><Link className="hover:underline" href="/lupa-password">Lupa Password</Link></li>
            <li><Link className="hover:underline" href="/login-admin">Perangkat Desa (RT/RW/Kadus/Admin)</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-emerald-900 py-4 text-center text-xs text-emerald-300">
        Smart Village Portal · {NAMA_DESA} · {KECAMATAN} · {KABUPATEN}
      </div>
    </footer>
  );
}
