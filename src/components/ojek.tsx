"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Kartu, Loading, StatusBadge, PesanSukses, api, fotoKeDataUrl } from "@/components/ui";
import { rupiah, tanggalWaktu, linkWa } from "@/lib/format";
import { PetaPin, PetaDuaPin, type Pin } from "@/components/peta";

/* eslint-disable @typescript-eslint/no-explicit-any */
export const LABEL_JENIS_OJEK: Record<string, string> = {
  ANTAR_ORANG: "🧍 Antar Orang",
  ANTAR_BARANG: "📦 Antar Barang",
  TITIP_BELANJA: "🛒 Titip Belanja",
  DELIVERY_MARKETPLACE: "🍲 Delivery Marketplace",
};

/** Bunyi bel singkat + getar HP. Audio bisa diblokir browser sebelum ada
 *  interaksi pengguna — kegagalan diabaikan, banner tetap tampil. */
function bunyiDanGetar() {
  try { navigator.vibrate?.([200, 100, 200]); } catch { /* abaikan */ }
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [880, 1174].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.18 + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.4);
    });
  } catch { /* abaikan */ }
}

function notifikasiBrowser(judul: string, isi: string) {
  try {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(judul, { body: isi, tag: "ojek-desa" });
    }
  } catch { /* abaikan */ }
}

const LABEL_STATUS_ORDER: Record<string, string> = {
  MENUNGGU_TOKO: "menunggu toko siap",
  MENCARI_DRIVER: "ditawarkan bergilir ke driver online",
  DIAMBIL: "sudah diambil driver",
  DIANTAR: "sedang diantar",
  SELESAI: "selesai",
  BATAL: "dibatalkan",
};

export function KartuOrderOjek({ o, aksi }: { o: any; aksi?: React.ReactNode }) {
  return (
    <li className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <strong className="text-emerald-950">{LABEL_JENIS_OJEK[o.jenis] ?? o.jenis}</strong>
          <span className="ml-2 font-mono text-xs font-bold text-slate-500">{o.kodeTiket}</span>
          {o.ringkasanItem && <p className="mt-1 text-sm font-semibold text-slate-700">🧺 {o.ringkasanItem}</p>}
          <p className="mt-1 text-sm text-slate-600">📍 {o.sumber === "MARKETPLACE" ? "Ambil di toko" : "Jemput"}: {o.titikJemput}</p>
          <p className="text-sm text-slate-600">🏁 Tujuan: {o.tujuan}</p>
          {o.catatan && <p className="mt-1 text-sm text-slate-500">📝 {o.catatan}</p>}
          <p className="mt-1 text-xs text-slate-400">{tanggalWaktu(o.createdAt)}</p>
        </div>
        <div className="text-right">
          <StatusBadge status={o.status} />
          <p className="mt-1.5 text-lg font-extrabold text-orange-600">{rupiah(o.tarif)}</p>
          <p className="text-[11px] text-slate-400">bayar ke driver</p>
        </div>
      </div>
      {o.driver && (
        <p className="mt-2.5 rounded-xl bg-teal-50 px-3 py-2 text-sm text-teal-900">
          🛵 Driver: <strong>{o.driver.nama}</strong> · {o.driver.motor} · {o.driver.platNomor}
          {o.driver.noWa && (
            <a href={linkWa(o.driver.noWa, `Halo, saya pemesan ojek ${o.kodeTiket}.`)} target="_blank" rel="noreferrer"
              className="ml-2 font-extrabold text-[#178a44] hover:underline">💬 Chat WA Driver</a>
          )}
        </p>
      )}
      {aksi}
    </li>
  );
}

/**
 * Panel Ojek & Antar Desa lengkap: tarif zona, driver online, form order
 * (warga login), order saya, daftar jadi driver, panel driver.
 * Dipakai halaman publik /ojek dan tab Ojek Portal Warga.
 */
export function PanelOjek() {
  const [data, setData] = useState<any>(null);
  const [pesan, setPesan] = useState("");
  const [form, setForm] = useState({ jenis: "ANTAR_ORANG", titikJemput: "", tujuan: "", zona: "", noWaPemesan: "", catatan: "" });
  const [pinAmbil, setPinAmbil] = useState<Pin>(null);
  const [pinAntar, setPinAntar] = useState<Pin>(null);
  const [tampilPeta, setTampilPeta] = useState(false);
  const [driverForm, setDriverForm] = useState({ motor: "", platNomor: "", noWa: "", fotoUrl: "" });
  const [tampilDriverForm, setTampilDriverForm] = useState(false);
  const [driverError, setDriverError] = useState("");
  const [banner, setBanner] = useState("");
  const [izinNotif, setIzinNotif] = useState<string>(
    typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported",
  );
  const [terakhirMuat, setTerakhirMuat] = useState<Date | null>(null);
  // Baseline untuk mendeteksi perubahan antar-refresh (bukan muatan pertama).
  const tawaranRef = useRef<number | null>(null);
  const statusOrderSayaRef = useRef<Map<number, string> | null>(null);

  const muat = useCallback(async () => {
    try {
      const d = await api<any>("/api/ojek");
      // Deteksi tawaran eksklusif baru untuk driver online.
      const tawaran = d.tawaranSaya ?? null;
      if (tawaran && tawaranRef.current !== tawaran.id) {
        const teks = `🔔 Tawaran order untuk Anda! ${LABEL_JENIS_OJEK[tawaran.jenis] ?? tawaran.jenis} · ambil di ${tawaran.titikAmbil} · ongkir ${rupiah(tawaran.tarif)}. Buka Dashboard Driver untuk menerima sebelum 35 detik habis.`;
        setBanner(teks);
        bunyiDanGetar();
        notifikasiBrowser("🛵 Tawaran Order Ojek Desa", `${tawaran.titikAmbil} · ${rupiah(tawaran.tarif)}`);
      }
      tawaranRef.current = tawaran?.id ?? null;
      // Deteksi perubahan status order saya (pemesan).
      const saya: any[] = d.orderSaya ?? [];
      if (statusOrderSayaRef.current) {
        for (const o of saya) {
          const sebelum = statusOrderSayaRef.current.get(o.id);
          if (sebelum && sebelum !== o.status) {
            const teks = `🔔 Order ${o.kodeTiket} sekarang ${LABEL_STATUS_ORDER[o.status] ?? o.status}${o.driver ? ` — driver ${o.driver.nama}` : ""}.`;
            setBanner(teks);
            bunyiDanGetar();
            notifikasiBrowser("🛵 Status Order Ojek", teks.replace("🔔 ", ""));
          }
        }
      }
      statusOrderSayaRef.current = new Map(saya.map((o) => [o.id, o.status]));
      setData(d);
      setTerakhirMuat(new Date());
      setForm((f) => ({ ...f, zona: f.zona || d.tarif?.[0]?.zona || "" }));
    } catch (e) {
      setPesan(e instanceof Error ? e.message : "Gagal memuat ojek desa.");
    }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  // Auto-refresh tiap 15 detik selama halaman terbuka (jeda saat tab
  // disembunyikan), plus refresh seketika saat tab kembali difokuskan.
  // Inilah cara driver/pemesan tahu ada perubahan tanpa refresh manual.
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") muat();
    }, 15000);
    const saatFokus = () => { if (document.visibilityState === "visible") muat(); };
    document.addEventListener("visibilitychange", saatFokus);
    window.addEventListener("focus", saatFokus);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", saatFokus);
      window.removeEventListener("focus", saatFokus);
    };
  }, [muat]);

  async function aktifkanNotifikasi() {
    if (!("Notification" in window)) { setIzinNotif("unsupported"); return; }
    try {
      const hasil = await Notification.requestPermission();
      setIzinNotif(hasil);
      if (hasil === "granted") {
        bunyiDanGetar();
        notifikasiBrowser("🔔 Notifikasi Ojek Desa aktif", "Order baru & perubahan status akan muncul di sini selama halaman ini terbuka.");
        setBanner("🔔 Notifikasi aktif. Selama halaman Ojek ini terbuka, order baru akan berbunyi, bergetar, dan muncul sebagai notifikasi.");
      } else {
        setBanner("Notifikasi browser belum diizinkan. Banner + bunyi di halaman ini tetap jalan selama halaman terbuka.");
      }
    } catch { setIzinNotif(Notification.permission); }
  }

  async function kirim(fn: () => Promise<any>, sukses: string) {
    setPesan("");
    try {
      const hasil = await fn();
      setPesan(typeof sukses === "string" ? sukses : hasil?.pesan ?? "Berhasil.");
      await muat();
      return hasil;
    } catch (err) {
      setPesan(err instanceof Error ? err.message : "Gagal.");
      return null;
    }
  }

  if (!data) return <Loading />;
  const tarifDipilih = data.tarif.find((t: any) => t.zona === form.zona);
  const driverSaya = data.driverSaya;

  return (
    <div className="space-y-4">
      <PesanSukses pesan={pesan} />
      {banner && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3.5 shadow-sm">
          <p className="flex-1 text-sm leading-relaxed font-semibold text-amber-950">{banner}</p>
          <button type="button" aria-label="Tutup pemberitahuan" onClick={() => setBanner("")}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-amber-700 transition hover:bg-amber-100">✕</button>
        </div>
      )}

      {/* Cara tahu ada pesanan — transparan soal batasnya */}
      <Kartu>
        <h2 className="font-extrabold text-emerald-950">🔔 Cara Driver Tahu Ada Pesanan</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-slate-600">
          <li>Warga order → sistem <strong>membagi order secara adil</strong>: ditawarkan eksklusif ke <strong>satu driver online</strong> selama 35 detik — yang paling lama tidak dapat order didahulukan. <strong>Tidak ada rebutan siapa cepat dia dapat.</strong></li>
          <li>Driver yang ditawari mendengar <strong>bunyi + getar</strong> di <strong>Dashboard Driver</strong> dan menekan <strong>Terima</strong> atau <strong>Tolak</strong>. Ditolak/timeout → order pindah ke driver berikutnya.</li>
          <li>Setelah diterima, alamat persis + pin titik ambil &amp; antar + WA pemesan baru tampil ke driver itu.</li>
        </ol>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Catatan jujur: belum ada WA/push otomatis ke HP driver saat aplikasi tertutup — itu butuh layanan WA gateway
          atau push notification berbayar/berizin khusus. Selama belum ada, driver online sebaiknya membiarkan Dashboard Driver terbuka.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {izinNotif === "granted" ? (
            <span className="rounded-xl bg-teal-50 px-4 py-2.5 text-sm font-extrabold text-teal-800 ring-1 ring-teal-100">✅ Notifikasi browser aktif</span>
          ) : izinNotif === "unsupported" ? (
            <span className="rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-600">Browser ini tidak mendukung notifikasi — banner + bunyi tetap jalan.</span>
          ) : (
            <button type="button" onClick={aktifkanNotifikasi}
              className="min-h-11 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-amber-700 active:scale-95">
              🔔 Aktifkan Notifikasi Order
            </button>
          )}
          <button type="button" onClick={() => muat()}
            className="min-h-11 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-extrabold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-200 active:scale-95">
            ↻ Refresh Sekarang
          </button>
          {terakhirMuat && (
            <span className="text-xs text-slate-400">
              Terakhir diperbarui {terakhirMuat.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" })} · auto-refresh 15 dtk
            </span>
          )}
        </div>
      </Kartu>

      {/* Tarif zona */}
      <Kartu>
        <h2 className="font-extrabold text-emerald-950">💰 Tarif per Zona</h2>
        <p className="mt-1 text-sm text-slate-500">
          Tarif tetap per zona (bukan per kilometer). Bayar tunai/transfer <strong>langsung ke driver</strong> —
          tidak ada potongan aplikasi.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {data.tarif.map((t: any) => (
            <div key={t.zona} className="rounded-2xl bg-amber-50 px-4 py-3 ring-1 ring-amber-100">
              <p className="text-sm font-semibold text-slate-600">{t.label}</p>
              <p className="text-xl font-extrabold text-orange-600">{rupiah(t.nominal)}</p>
            </div>
          ))}
        </div>
      </Kartu>

      {/* Driver online */}
      <Kartu>
        <h2 className="font-extrabold text-emerald-950">🛵 Driver Online Sekarang ({data.driverOnline.length})</h2>
        {data.driverOnline.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            Belum ada driver yang online saat ini. Order tetap bisa dibuat — driver yang online berikutnya bisa mengambilnya,
            atau hubungi perangkat desa bila mendesak.
          </p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {data.driverOnline.map((d: any) => (
              <li key={d.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                {d.fotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={d.fotoUrl} alt={d.nama} className="h-14 w-14 shrink-0 rounded-2xl object-cover" />
                ) : (
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-xl font-extrabold text-white" aria-hidden>
                    {d.nama.trim().charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-emerald-950">
                    <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-green-500" aria-label="online" />
                    {d.nama}
                  </p>
                  <p className="truncate text-xs text-slate-500">{d.motor} · {d.platNomor}</p>
                  <p className="text-xs text-slate-500">📍 {d.dusun} RT {d.rt}/RW {d.rw}</p>
                </div>
                <a href={linkWa(d.noWa, "Halo, saya mau pesan Ojek & Antar Desa.")} target="_blank" rel="noreferrer"
                  className="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-[#1faa55] px-3 py-2 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#178a44] active:scale-95">
                  💬 WA
                </a>
              </li>
            ))}
          </ul>
        )}
      </Kartu>

      {/* Form order */}
      <Kartu>
        <h2 className="font-extrabold text-emerald-950">🛵 Pesan Ojek / Antar</h2>
        {!data.loginWarga ? (
          <div className="mt-2">
            <p className="text-sm leading-relaxed text-slate-600">
              Memesan ojek memakai akun Portal Warga supaya order tercatat, driver tahu siapa pemesannya,
              dan statusnya bisa dipantau pakai kode tiket.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/login-warga" className="btn !px-5 !py-3">Login Portal Warga</Link>
              <Link href="/daftar-warga" className="btn-ghost !px-5 !py-3">Daftar Akun Warga</Link>
              <Link href="/login-driver" className="btn-ghost !px-5 !py-3">🛵 Login Driver</Link>
            </div>
          </div>
        ) : (
          <form className="mt-3 grid gap-3" onSubmit={async (e) => {
            e.preventDefault();
            const hasil = await kirim(
              () => api("/api/ojek", { method: "POST", body: JSON.stringify({ ...form, latAmbil: pinAmbil?.lat, lngAmbil: pinAmbil?.lng, latAntar: pinAntar?.lat, lngAntar: pinAntar?.lng }) }),
              "Order terkirim! Sistem langsung menawarkannya bergilir ke driver online — pantau statusnya di Order Saya di bawah.",
            );
            if (hasil) setForm({ ...form, titikJemput: "", tujuan: "", catatan: "" });
          }}>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(LABEL_JENIS_OJEK).map(([nilai, label]) => (
                <button key={nilai} type="button" onClick={() => setForm({ ...form, jenis: nilai })}
                  className={`min-h-14 rounded-2xl px-2 py-2.5 text-sm font-extrabold ring-1 transition active:scale-95 ${form.jenis === nilai ? "bg-teal-700 text-white ring-teal-700" : "bg-white text-slate-600 ring-slate-200 hover:bg-teal-50"}`}>
                  {label}
                </button>
              ))}
            </div>
            <div><label className="label">Titik Jemput *</label>
              <input className="input" required placeholder="mis. Rumah saya, Dusun 1 RT 001 dekat pos ronda"
                value={form.titikJemput} onChange={(e) => setForm({ ...form, titikJemput: e.target.value })} /></div>
            <div><label className="label">Tujuan *</label>
              <input className="input" required placeholder="mis. Puskesmas Kasomalang / pasar / rumah saudara di Dusun 3"
                value={form.tujuan} onChange={(e) => setForm({ ...form, tujuan: e.target.value })} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="label">Zona Tarif *</label>
                <select className="input" value={form.zona} onChange={(e) => setForm({ ...form, zona: e.target.value })}>
                  {data.tarif.map((t: any) => (
                    <option key={t.zona} value={t.zona}>{t.label} — {rupiah(t.nominal)}</option>
                  ))}
                </select></div>
              <div><label className="label">No. WA Saya *</label>
                <input className="input" required inputMode="tel" placeholder="08…"
                  value={form.noWaPemesan} onChange={(e) => setForm({ ...form, noWaPemesan: e.target.value })} /></div>
            </div>
            <div className="rounded-2xl bg-teal-50/70 p-3.5 ring-1 ring-teal-100">
              <button type="button" onClick={() => setTampilPeta((v) => !v)}
                className="flex w-full items-center justify-between text-sm font-extrabold text-teal-900">
                📍 Pin Titik Jemput &amp; Tujuan di Peta (disarankan)
                <span aria-hidden>{tampilPeta ? "▴" : "▾"}</span>
              </button>
              {tampilPeta && (
                <div className="mt-3 grid gap-4">
                  <div>
                    <p className="label">Pin Titik Jemput</p>
                    <PetaPin pin={pinAmbil} onPin={setPinAmbil} editable label="Peta pin titik jemput" tinggi="h-48" />
                  </div>
                  <div>
                    <p className="label">Pin Tujuan</p>
                    <PetaPin pin={pinAntar} onPin={setPinAntar} editable label="Peta pin tujuan" tinggi="h-48" />
                  </div>
                  <p className="text-xs text-slate-500">Pin membantu driver menemukan lokasi; alamat teks + patokan di atas tetap yang utama.</p>
                </div>
              )}
            </div>
            <div><label className="label">Catatan (opsional)</label>
              <textarea className="input" rows={2} placeholder="mis. barangnya 1 karung beras; titip belanja: gula 1 kg, minyak 1 liter (uang dititipkan tunai)"
                value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })} /></div>
            <button className="btn !py-3.5">
              🛵 Pesan Sekarang{tarifDipilih ? ` · ${rupiah(tarifDipilih.nominal)} bayar ke driver` : ""}
            </button>
          </form>
        )}
      </Kartu>

      {/* Order saya */}
      {data.loginWarga && (data.orderSaya ?? []).length > 0 && (
        <Kartu>
          <h2 className="mb-3 font-extrabold text-emerald-950">🧾 Order Saya</h2>
          <ul className="space-y-3">
            {data.orderSaya.map((o: any) => (
              <KartuOrderOjek key={o.id} o={o} aksi={
                ["MENUNGGU_TOKO", "MENCARI_DRIVER"].includes(o.status) ? (
                  <button className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 ring-1 ring-red-100 transition active:scale-95"
                    onClick={() => kirim(() => api("/api/ojek", { method: "PATCH", body: JSON.stringify({ id: o.id, aksi: "BATAL_PEMESAN" }) }), "Order dibatalkan.")}>
                    ✕ Batalkan Order
                  </button>
                ) : undefined
              } />
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500">
            Kode tiket order bisa dipakai cek status tanpa login di menu <Link href="/cek-status" className="font-bold text-teal-700">Cek Status</Link>.
          </p>
        </Kartu>
      )}

      {/* Panel driver / daftar driver */}
      {data.loginWarga && (
        <Kartu>
          <h2 className="font-extrabold text-emerald-950">🏍️ Jadi Driver Desa</h2>
          {driverSaya ? (
            <div className="mt-2">
              <p className="text-sm text-slate-600">
                Status driver Anda: <StatusBadge status={driverSaya.status} />
                {driverSaya.status === "MENUNGGU" && " — menunggu acc admin desa. Anda bisa online setelah di-acc."}
                {driverSaya.status === "DITOLAK" && driverSaya.catatanAdmin && ` Alasan: ${driverSaya.catatanAdmin}`}
                {driverSaya.status === "NONAKTIF" && " — dinonaktifkan admin. Hubungi perangkat desa bila perlu diaktifkan lagi."}
              </p>
              {driverSaya.status === "AKTIF" && (
                <button
                  className={`mt-3 min-h-12 rounded-2xl px-5 py-3 font-extrabold text-white shadow-sm transition active:scale-95 ${driverSaya.online ? "bg-slate-600 hover:bg-slate-700" : "bg-[#1faa55] hover:bg-[#178a44]"}`}
                  onClick={() => kirim(
                    () => api("/api/ojek/driver", { method: "PATCH", body: JSON.stringify({ online: !driverSaya.online }) }),
                    driverSaya.online ? "Anda offline. Tawaran order berhenti masuk." : "Anda ONLINE. Order ditawarkan bergilir ke Anda — buka Dashboard Driver.",
                  )}>
                  {driverSaya.online ? "⏸️ Matikan (Offline)" : "🟢 Nyalakan (Online)"}
                </button>
              )}
              {data.tawaranSaya && (
                <div role="alert" className="mt-5 rounded-2xl border-2 border-amber-400 bg-amber-50 p-4">
                  <p className="font-extrabold text-amber-950">
                    🔔 Ada tawaran order untuk Anda! {LABEL_JENIS_OJEK[data.tawaranSaya.jenis] ?? data.tawaranSaya.jenis} ·
                    ambil di {data.tawaranSaya.titikAmbil} · ongkir {rupiah(data.tawaranSaya.tarif)}
                  </p>
                  <Link href="/driver" className="btn-amber mt-3 !px-5 !py-3">Buka Dashboard Driver — Terima/Tolak (35 dtk)</Link>
                </div>
              )}
              {driverSaya.status === "AKTIF" && (
                <Link href="/driver"
                  className="mt-4 flex min-h-12 items-center justify-center rounded-2xl bg-teal-700 px-5 py-3 font-extrabold text-white shadow-sm transition active:scale-[0.98]">
                  🛵 Buka Dashboard Driver (tawaran, peta, penghasilan)
                </Link>
              )}
              {(data.orderDriver ?? []).filter((o: any) => ["DIAMBIL", "DIANTAR"].includes(o.status)).length > 0 && (
                <>
                  <h3 className="mt-5 mb-2 font-extrabold text-emerald-950">🛵 Order yang Sedang Anda Antar</h3>
                  <ul className="space-y-3">
                    {data.orderDriver.filter((o: any) => ["DIAMBIL", "DIANTAR"].includes(o.status)).map((o: any) => (
                      <KartuOrderOjek key={o.id} o={o} aksi={
                        <div className="mt-3 flex flex-wrap gap-2">
                          {o.status === "DIAMBIL" && (
                            <button className="min-h-11 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-extrabold text-white transition active:scale-95"
                              onClick={() => kirim(() => api("/api/ojek", { method: "PATCH", body: JSON.stringify({ id: o.id, aksi: "ANTAR" }) }), "Status: sedang diantar.")}>
                              🛵 Mulai Antar
                            </button>
                          )}
                          <button className="min-h-11 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-extrabold text-white transition active:scale-95"
                            onClick={() => kirim(() => api("/api/ojek", { method: "PATCH", body: JSON.stringify({ id: o.id, aksi: "SELESAI" }) }), "Order selesai. Terima kasih!")}>
                            ✅ Selesai
                          </button>
                          <a href={linkWa(o.noWaPemesan, `Halo, saya driver untuk order ${o.kodeTiket}, sedang menuju titik jemput.`)} target="_blank" rel="noreferrer"
                            className="inline-flex min-h-11 items-center rounded-xl bg-[#1faa55] px-4 py-2.5 text-sm font-extrabold text-white transition active:scale-95">
                            💬 WA Pemesan
                          </a>
                          <button className="min-h-11 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 ring-1 ring-red-100 transition active:scale-95"
                            onClick={() => kirim(() => api("/api/ojek", { method: "PATCH", body: JSON.stringify({ id: o.id, aksi: "BATAL_DRIVER" }) }), "Order dilepas kembali ke antrean driver lain.")}>
                            Lepas Order
                          </button>
                        </div>
                      } />
                    ))}
                  </ul>
                </>
              )}
            </div>
          ) : !tampilDriverForm ? (
            <div className="mt-2">
              <p className="text-sm leading-relaxed text-slate-600">
                Punya motor dan mau jadi driver ojek desa? Daftar di sini — admin desa memeriksa dulu (acc),
                setelah itu Anda bisa online/offline sendiri dan menerima tawaran order bergilir di Dashboard Driver. Tarif dibayar pemesan
                langsung ke Anda, tanpa potongan.
              </p>
              <button className="btn-amber mt-4 !px-5 !py-3" onClick={() => setTampilDriverForm(true)}>
                🏍️ Daftar Jadi Driver
              </button>
            </div>
          ) : (
            <form className="mt-3 grid gap-3" onSubmit={async (e) => {
              e.preventDefault();
              setDriverError("");
              // Validasi di sini supaya alasannya tampil di dekat form,
              // bukan cuma "400" di console browser.
              const wa = driverForm.noWa.replace(/\D/g, "").replace(/^62/, "0");
              if (!driverForm.motor.trim() || !driverForm.platNomor.trim()) {
                setDriverError("Jenis motor dan plat nomor wajib diisi."); return;
              }
              if (!/^08\d{7,13}$/.test(wa)) {
                setDriverError("Nomor WA driver harus nomor HP Indonesia yang valid, diawali 08 (mis. 081234567890)."); return;
              }
              try {
                await api("/api/ojek/driver", { method: "POST", body: JSON.stringify({ ...driverForm, noWa: wa }) });
                setPesan("Pendaftaran driver terkirim, menunggu acc admin desa. Setelah di-acc, masuk lewat Login Driver untuk online.");
                setTampilDriverForm(false);
                await muat();
              } catch (err) {
                setDriverError(err instanceof Error ? err.message : "Pendaftaran driver gagal.");
              }
            }}>
              {driverError && (
                <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-semibold text-red-800">
                  ⚠️ {driverError}
                </p>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className="label">Motor *</label>
                  <input className="input" required placeholder="mis. Honda Beat 2020"
                    value={driverForm.motor} onChange={(e) => setDriverForm({ ...driverForm, motor: e.target.value })} /></div>
                <div><label className="label">Plat Nomor *</label>
                  <input className="input uppercase" required placeholder="mis. T 1234 AB"
                    value={driverForm.platNomor} onChange={(e) => setDriverForm({ ...driverForm, platNomor: e.target.value })} /></div>
              </div>
              <div><label className="label">No. WA Driver *</label>
                <input className="input" required inputMode="tel" placeholder="mis. 081234567890"
                  value={driverForm.noWa} onChange={(e) => setDriverForm({ ...driverForm, noWa: e.target.value })} />
                <p className="mt-1 text-xs text-slate-400">Nomor HP/WA aktif diawali 08 — dipakai pemesan menghubungi Anda.</p></div>
              <label className="btn-ghost cursor-pointer">📷 Foto Driver (disarankan)
                <input type="file" accept="image/*" capture="environment" className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]; e.target.value = "";
                    if (file) {
                      try { const url = await fotoKeDataUrl(file, 600, 0.75); setDriverForm((f) => ({ ...f, fotoUrl: url })); }
                      catch { setPesan("Foto gagal diproses."); }
                    }
                  }} />
              </label>
              {driverForm.fotoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={driverForm.fotoUrl} alt="Pratinjau foto driver" className="h-36 w-36 rounded-2xl border border-slate-200 object-cover" />
              )}
              <div className="flex gap-2">
                <button className="btn flex-1 !py-3.5">Kirim Pendaftaran Driver</button>
                <button type="button" className="btn-ghost" onClick={() => setTampilDriverForm(false)}>Batal</button>
              </div>
            </form>
          )}
        </Kartu>
      )}
    </div>
  );
}
