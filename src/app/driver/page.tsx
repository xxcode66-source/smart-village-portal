"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Kartu, Loading, StatusBadge, PesanSukses, api } from "@/components/ui";
import { HalamanPublik, usePublik } from "@/components/publik";
import { PetaDuaPin, PetaPin, type Pin } from "@/components/peta";
import { rupiah, tanggalWaktu, linkWa } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */

// v12 dashboard driver khusus HP: online/offline besar, layar tawaran
// eksklusif hitung mundur 35 detik (bukan daftar rebutan), order aktif
// dengan peta titik ambil & antar, riwayat + penghasilan.

const LABEL_JENIS: Record<string, string> = {
  ANTAR_ORANG: "🧍 Antar Orang",
  ANTAR_BARANG: "📦 Antar Barang",
  TITIP_BELANJA: "🛒 Titip Belanja",
  DELIVERY_MARKETPLACE: "🍲 Delivery Marketplace",
};

function bunyiDanGetar() {
  try { navigator.vibrate?.([250, 100, 250, 100, 400]); } catch { /* abaikan */ }
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [880, 1174, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.14, ctx.currentTime + i * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.22 + 0.4);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.22);
      osc.stop(ctx.currentTime + i * 0.22 + 0.45);
    });
  } catch { /* abaikan */ }
}

export default function DriverPage() {
  const { konten } = usePublik();
  const [data, setData] = useState<any>(null);
  const [pesan, setPesan] = useState("");
  const [sisaDetik, setSisaDetik] = useState<number | null>(null);
  const [profilForm, setProfilForm] = useState({ motor: "", platNomor: "", noWa: "" });
  const [tampilProfil, setTampilProfil] = useState(false);
  const tawaranIdRef = useRef<number | null>(null);

  const muat = useCallback(async () => {
    try {
      const d = await api<any>("/api/driver");
      if (d.tawaran && tawaranIdRef.current !== d.tawaran.id) bunyiDanGetar();
      tawaranIdRef.current = d.tawaran?.id ?? null;
      setData(d);
      if (d.driver) {
        setProfilForm((f) => (f.motor ? f : {
          motor: d.driver.motor ?? "", platNomor: d.driver.platNomor ?? "", noWa: d.driver.noWa ?? "",
        }));
      }
    } catch (e) {
      setPesan(e instanceof Error ? e.message : "Gagal memuat dashboard driver.");
    }
  }, []);

  useEffect(() => { muat(); }, [muat]);
  // Polling 5 detik saat online (tawaran cuma 35 detik), 15 detik selain itu.
  useEffect(() => {
    const jeda = data?.driver?.online ? 5000 : 15000;
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") muat();
    }, jeda);
    return () => clearInterval(interval);
  }, [muat, data?.driver?.online]);

  // Hitung mundur tawaran.
  useEffect(() => {
    if (!data?.tawaran?.tawaranSampai) { setSisaDetik(null); return; }
    const hitung = () =>
      setSisaDetik(Math.max(0, Math.ceil((new Date(data.tawaran.tawaranSampai).getTime() - Date.now()) / 1000)));
    hitung();
    const t = setInterval(hitung, 500);
    return () => clearInterval(t);
  }, [data?.tawaran?.id, data?.tawaran?.tawaranSampai]);

  async function kirim(fn: () => Promise<any>, sukses: string) {
    setPesan("");
    try {
      await fn();
      setPesan(sukses);
      await muat();
    } catch (err) {
      setPesan(err instanceof Error ? err.message : "Gagal.");
      await muat();
    }
  }

  function ambilLokasi(): Promise<Pin> {
    return new Promise((resolve) => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => resolve(null),
        { timeout: 6000 },
      );
    });
  }

  async function ubahOnline(online: boolean) {
    const pin = online ? await ambilLokasi() : null;
    await kirim(
      () => api("/api/driver", {
        method: "PATCH",
        body: JSON.stringify({ aksi: online ? "ONLINE" : "OFFLINE", lat: pin?.lat, lng: pin?.lng }),
      }),
      online
        ? "Anda ONLINE. Order akan ditawarkan bergilir ke Anda — tidak perlu rebutan, tunggu bunyi tawaran di halaman ini."
        : "Anda offline. Tawaran order berhenti masuk.",
    );
  }

  const driver = data?.driver;
  const tawaran = data?.tawaran;
  const aktif = data?.orderAktif;

  return (
    <HalamanPublik profil={konten?.profil}>
      <section className="bg-gradient-to-br from-emerald-950 via-teal-900 to-teal-700 text-white">
        <div className="mx-auto max-w-2xl px-4 py-8">
          <p className="text-xs font-bold tracking-widest text-amber-300 uppercase">Ojek &amp; Antar Desa</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">🛵 Dashboard Driver</h1>
          <p className="mt-2 text-sm text-teal-50">
            Order dibagi sistem secara bergilir dan adil — yang paling lama tidak dapat order
            didahulukan. Tidak ada rebutan siapa cepat dia dapat.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <PesanSukses pesan={pesan} />
        {!data && <Loading />}

        {data && !data.loginWarga && (
          <Kartu>
            <h2 className="font-extrabold text-emerald-950">Login dulu, Pak/Bu Driver</h2>
            <p className="mt-1 text-sm text-slate-600">
              Dashboard driver memakai akun Portal Warga yang sama dengan pendaftaran driver Anda
              (NIK + password yang sama) — masuk lewat pintu khusus driver supaya langsung ke sini.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/login-driver" className="btn !px-5 !py-3">🛵 Login Driver</Link>
              <Link href="/ojek" className="btn-ghost !px-5 !py-3">Info Ojek Desa</Link>
            </div>
          </Kartu>
        )}

        {data?.loginWarga && !driver && (
          <Kartu>
            <h2 className="font-extrabold text-emerald-950">Anda belum terdaftar sebagai driver</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Punya motor dan mau antar warga/barang/makanan marketplace? Daftar dulu di halaman
              Ojek Desa — admin desa memeriksa (acc), setelah itu dashboard ini aktif.
            </p>
            <Link href="/ojek" className="btn-amber mt-4 !px-5 !py-3">🏍️ Daftar Jadi Driver</Link>
          </Kartu>
        )}

        {driver && driver.status !== "AKTIF" && (
          <Kartu>
            <h2 className="font-extrabold text-emerald-950">Status driver: <StatusBadge status={driver.status} /></h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {driver.status === "MENUNGGU" && "Pendaftaran Anda sedang menunggu acc admin desa. Anda bisa online begitu di-acc — halaman ini akan berubah sendiri."}
              {driver.status === "DITOLAK" && `Pendaftaran ditolak.${driver.catatanAdmin ? ` Alasan admin: ${driver.catatanAdmin}` : ""} Anda bisa mendaftar ulang di halaman Ojek Desa.`}
              {driver.status === "NONAKTIF" && "Akun driver Anda dinonaktifkan admin. Hubungi perangkat desa bila perlu diaktifkan lagi."}
            </p>
            <Link href="/ojek" className="btn-ghost mt-4 !px-5 !py-3">Ke Halaman Ojek Desa</Link>
          </Kartu>
        )}

        {driver?.status === "AKTIF" && (
          <>
            {/* Online/offline + penghasilan */}
            <Kartu>
              <div className="flex items-center gap-3">
                {driver.fotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={driver.fotoUrl} alt={driver.nama} className="h-14 w-14 rounded-2xl object-cover" />
                ) : (
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-700 text-xl font-extrabold text-white" aria-hidden>
                    {driver.nama.trim().charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-extrabold text-emerald-950">{driver.nama}</p>
                  <p className="truncate text-sm text-slate-500">{driver.motor} · {driver.platNomor}</p>
                  <p className="text-xs text-slate-400">📍 {driver.dusun} RT {driver.rt}/RW {driver.rw}</p>
                </div>
                <span className={`badge ${driver.online ? "bg-green-100 text-green-800" : "bg-slate-100 text-slate-500"}`}>
                  {driver.online ? "● ONLINE" : "○ OFFLINE"}
                </span>
              </div>
              <button type="button" onClick={() => ubahOnline(!driver.online)}
                className={`mt-4 min-h-14 w-full rounded-2xl px-5 py-4 text-lg font-extrabold text-white shadow-md transition active:scale-[0.98] ${
                  driver.online ? "bg-slate-600 hover:bg-slate-700" : "bg-[#1faa55] hover:bg-[#178a44]"
                }`}>
                {driver.online ? "⏸️ Matikan — Saya Offline" : "🟢 Nyalakan — Saya Online, Siap Terima Order"}
              </button>
              <p className="mt-2 text-center text-xs text-slate-400">
                Saat online, biarkan halaman ini terbuka: tawaran order berbunyi + bergetar di sini.
                Lokasi hanya dikirim saat Anda menekan online (izin browser) untuk menimbang jarak —
                bukan pelacakan terus-menerus.
              </p>
              {data.penghasilan && (
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  {[
                    ["Hari Ini", data.penghasilan.hariIni, data.penghasilan.orderHariIni],
                    ["Bulan Ini", data.penghasilan.bulanIni, data.penghasilan.orderBulanIni],
                    ["Total", data.penghasilan.total, data.penghasilan.orderTotal],
                  ].map(([label, nominal, jumlah]: any) => (
                    <div key={label} className="rounded-2xl bg-amber-50 px-2 py-3 ring-1 ring-amber-100">
                      <p className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">{label}</p>
                      <p className="text-base font-extrabold text-orange-600 sm:text-lg">{rupiah(nominal)}</p>
                      <p className="text-[11px] text-slate-400">{jumlah} order selesai</p>
                    </div>
                  ))}
                </div>
              )}
            </Kartu>

            {/* Layar tawaran eksklusif */}
            {tawaran && !aktif && (
              <section role="alert" className="overflow-hidden rounded-3xl border-2 border-amber-400 bg-amber-50 shadow-lg">
                <div className="bg-amber-500 px-5 py-3 text-white">
                  <p className="flex items-center justify-between font-extrabold">
                    <span>🔔 TAWARAN ORDER UNTUK ANDA</span>
                    <span className="rounded-full bg-white px-3 py-1 text-lg text-amber-700 tabular-nums">
                      {sisaDetik ?? "–"} dtk
                    </span>
                  </p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-amber-700/40">
                    <div className="h-full rounded-full bg-white transition-all duration-500"
                      style={{ width: `${Math.min(100, ((sisaDetik ?? 0) / (data.durasiTawaranDetik || 35)) * 100)}%` }} />
                  </div>
                </div>
                <div className="p-5">
                  <p className="text-lg font-extrabold text-emerald-950">
                    {LABEL_JENIS[tawaran.jenis] ?? tawaran.jenis}
                    <span className="ml-2 font-mono text-xs font-bold text-slate-500">{tawaran.kodeTiket}</span>
                  </p>
                  {tawaran.ringkasanItem && (
                    <p className="mt-1 font-semibold text-slate-700">🧺 {tawaran.ringkasanItem}</p>
                  )}
                  <dl className="mt-3 space-y-1.5 text-sm text-slate-700">
                    <div>🏪 <strong>Titik ambil:</strong> {tawaran.titikAmbil}
                      {tawaran.jarakKeAmbilKm != null && <> · ±{String(tawaran.jarakKeAmbilKm).replace(".", ",")} km dari Anda</>}
                    </div>
                    <div>🏠 <strong>Diantar ke area:</strong> {tawaran.areaAntar ?? "alamat persis tampil setelah diterima"}</div>
                    <div>💰 <strong>Ongkir Anda terima:</strong>{" "}
                      <span className="text-lg font-extrabold text-orange-600">{rupiah(tawaran.tarif)}</span>
                    </div>
                  </dl>
                  <p className="mt-2 text-xs text-slate-500">
                    Alamat persis &amp; WA pemesan baru tampil setelah Anda terima (privasi pembeli).
                    Kalau ditolak/timeout, order pindah ke driver berikutnya — tidak apa-apa.
                  </p>
                  {tawaran.latAmbil != null && tawaran.lngAmbil != null && (
                    <div className="mt-3">
                      <PetaPin pin={{ lat: tawaran.latAmbil, lng: tawaran.lngAmbil }} label="Peta titik ambil" tinggi="h-44" />
                    </div>
                  )}
                  <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
                    <button type="button"
                      onClick={() => kirim(
                        () => api("/api/driver", { method: "PATCH", body: JSON.stringify({ aksi: "TERIMA", id: tawaran.id }) }),
                        "Order diterima! Alamat persis & WA pemesan tampil di bawah. Gas ke titik ambil 🛵",
                      )}
                      className="min-h-14 rounded-2xl bg-[#1faa55] px-5 py-4 text-lg font-extrabold text-white shadow-md transition active:scale-[0.98]">
                      ✅ TERIMA ORDER
                    </button>
                    <button type="button"
                      onClick={() => kirim(
                        () => api("/api/driver", { method: "PATCH", body: JSON.stringify({ aksi: "TOLAK", id: tawaran.id }) }),
                        "Tawaran ditolak, order dipindah ke driver berikutnya. Anda tetap online untuk tawaran selanjutnya.",
                      )}
                      className="min-h-14 rounded-2xl bg-white px-5 py-4 font-extrabold text-slate-600 ring-1 ring-slate-300 transition active:scale-[0.98]">
                      Tolak
                    </button>
                  </div>
                </div>
              </section>
            )}

            {driver.online && !tawaran && !aktif && (
              <Kartu>
                <p className="text-center text-sm leading-relaxed text-slate-600">
                  🟢 Anda online dan masuk giliran. Belum ada tawaran saat ini — order berikutnya
                  akan ditawarkan bergilir, yang paling lama menunggu didahulukan.
                  Halaman ini memeriksa tiap 5 detik.
                </p>
              </Kartu>
            )}

            {/* Order aktif */}
            {aktif && (
              <Kartu>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-extrabold text-emerald-950">
                      {LABEL_JENIS[aktif.jenis] ?? aktif.jenis}
                      <span className="ml-2 font-mono text-xs font-bold text-slate-500">{aktif.kodeTiket}</span>
                    </h2>
                    {aktif.ringkasanItem && <p className="mt-0.5 font-semibold text-slate-700">🧺 {aktif.ringkasanItem}</p>}
                  </div>
                  <div className="text-right">
                    <StatusBadge status={aktif.status} />
                    <p className="mt-1 text-lg font-extrabold text-orange-600">{rupiah(aktif.tarif)}</p>
                  </div>
                </div>
                <dl className="mt-3 space-y-1.5 text-sm text-slate-700">
                  <div>🏪 <strong>Ambil di:</strong> {aktif.titikJemput}</div>
                  <div>🏠 <strong>Antar ke:</strong> {aktif.tujuan}</div>
                  <div>🧍 <strong>Pemesan:</strong> {aktif.namaPemesan}</div>
                  {aktif.kodeAmbil && aktif.sumber === "MARKETPLACE" && (
                    <div>🔑 <strong>Kode ambil di toko:</strong> <span className="font-mono font-extrabold">{aktif.kodeAmbil}</span> — sebutkan ke penjual.</div>
                  )}
                  {aktif.catatan && <div>📝 {aktif.catatan}</div>}
                </dl>
                {(aktif.latAmbil != null || aktif.latAntar != null) && (
                  <div className="mt-3">
                    <PetaDuaPin
                      pinAmbil={aktif.latAmbil != null ? { lat: aktif.latAmbil, lng: aktif.lngAmbil } : null}
                      pinAntar={aktif.latAntar != null ? { lat: aktif.latAntar, lng: aktif.lngAntar } : null}
                      labelAmbil="Titik ambil" labelAntar="Titik antar"
                    />
                  </div>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <a href={linkWa(aktif.noWaPemesan, `Halo, saya driver Ojek Desa untuk order ${aktif.kodeTiket}.`)}
                    target="_blank" rel="noreferrer"
                    className="inline-flex min-h-12 flex-1 items-center justify-center rounded-2xl bg-[#1faa55] px-4 py-3 font-extrabold text-white transition active:scale-[0.98]">
                    💬 WA Pemesan
                  </a>
                  {aktif.status === "DIAMBIL" && (
                    <button type="button"
                      onClick={() => kirim(
                        () => api("/api/driver", { method: "PATCH", body: JSON.stringify({ aksi: "ANTAR", id: aktif.id }) }),
                        "Status: sedang diantar. Hati-hati di jalan 🛵",
                      )}
                      className="min-h-12 flex-1 rounded-2xl bg-amber-600 px-4 py-3 font-extrabold text-white transition active:scale-[0.98]">
                      🛵 Barang/Penumpang Sudah Diambil — Mulai Antar
                    </button>
                  )}
                  <button type="button"
                    onClick={() => kirim(
                      () => api("/api/driver", { method: "PATCH", body: JSON.stringify({ aksi: "SELESAI", id: aktif.id }) }),
                      `Order selesai, ${rupiah(aktif.tarif)} masuk penghasilan Anda. Terima kasih!`,
                    )}
                    className="min-h-12 flex-1 rounded-2xl bg-teal-700 px-4 py-3 font-extrabold text-white transition active:scale-[0.98]">
                    ✅ Selesai Diantar
                  </button>
                  <button type="button"
                    onClick={() => kirim(
                      () => api("/api/driver", { method: "PATCH", body: JSON.stringify({ aksi: "BATAL_DRIVER", id: aktif.id }) }),
                      "Order dilepas dan ditawarkan ulang ke driver lain.",
                    )}
                    className="min-h-12 rounded-2xl bg-red-50 px-4 py-3 font-bold text-red-700 ring-1 ring-red-100 transition active:scale-[0.98]">
                    Lepas Order
                  </button>
                </div>
              </Kartu>
            )}

            {/* Profil */}
            <Kartu>
              <button type="button" onClick={() => setTampilProfil((v) => !v)}
                className="flex w-full items-center justify-between font-extrabold text-emerald-950">
                ⚙️ Profil Driver (motor, plat, WA)
                <span aria-hidden>{tampilProfil ? "▴" : "▾"}</span>
              </button>
              {tampilProfil && (
                <form className="mt-3 grid gap-3" onSubmit={(e) => {
                  e.preventDefault();
                  kirim(
                    () => api("/api/driver", { method: "PATCH", body: JSON.stringify({ aksi: "PROFIL", ...profilForm }) }),
                    "Profil driver diperbarui.",
                  );
                }}>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div><label className="label">Motor *</label>
                      <input className="input" required value={profilForm.motor}
                        onChange={(e) => setProfilForm({ ...profilForm, motor: e.target.value })} /></div>
                    <div><label className="label">Plat Nomor *</label>
                      <input className="input uppercase" required value={profilForm.platNomor}
                        onChange={(e) => setProfilForm({ ...profilForm, platNomor: e.target.value })} /></div>
                  </div>
                  <div><label className="label">No. WA Driver *</label>
                    <input className="input" required inputMode="tel" value={profilForm.noWa}
                      onChange={(e) => setProfilForm({ ...profilForm, noWa: e.target.value })} /></div>
                  <button className="btn !py-3">Simpan Profil</button>
                </form>
              )}
            </Kartu>

            {/* Riwayat */}
            {(data.riwayat ?? []).length > 0 && (
              <Kartu>
                <h2 className="mb-3 font-extrabold text-emerald-950">🧾 Riwayat Order Saya</h2>
                <ul className="space-y-2.5">
                  {data.riwayat.map((o: any) => (
                    <li key={o.id} className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-emerald-950">
                          {LABEL_JENIS[o.jenis] ?? o.jenis} · {o.ringkasanItem ?? o.tujuan}
                        </p>
                        <p className="text-xs text-slate-400">
                          {o.kodeTiket} · {tanggalWaktu(o.selesaiPada ?? o.createdAt)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <StatusBadge status={o.status} />
                        {o.status === "SELESAI" && <p className="mt-1 font-extrabold text-orange-600">{rupiah(o.tarif)}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </Kartu>
            )}
          </>
        )}
      </main>
    </HalamanPublik>
  );
}
