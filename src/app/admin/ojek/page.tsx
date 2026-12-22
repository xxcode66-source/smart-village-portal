"use client";
import { useCallback, useEffect, useState } from "react";
import { ShellAdmin, Kartu, Loading, ErrorBox, StatusBadge, PesanSukses, api } from "@/components/ui";
import { KartuOrderOjek } from "@/components/ojek";
import { rupiah, tanggalWaktu, linkWa } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function AdminOjekPage() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [alasan, setAlasan] = useState<Record<number, string>>({});
  const [tarifForm, setTarifForm] = useState<Record<string, string>>({});

  const muat = useCallback(async () => {
    try { setData(await api("/api/admin/ojek")); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  async function aksi(fn: () => Promise<any>, sukses: string) {
    setPesan("");
    try { await fn(); setPesan(sukses); muat(); }
    catch (err) { setPesan(err instanceof Error ? err.message : "Gagal."); }
  }

  if (error) return <ShellAdmin judul="Ojek & Antar Desa"><ErrorBox pesan={error} /></ShellAdmin>;
  if (!data) return <ShellAdmin judul="Ojek & Antar Desa"><Loading /></ShellAdmin>;

  return (
    <ShellAdmin judul="Ojek & Antar Desa">
      <PesanSukses pesan={pesan} />
      <div className="mb-4 rounded-3xl bg-gradient-to-br from-emerald-900 to-teal-700 p-5 text-white">
        <p className="text-lg font-extrabold">🛵 {data.menunggu} driver menunggu acc · {data.orderBerjalan} order berjalan</p>
        <p className="mt-1 text-sm text-teal-50">
          Driver adalah warga terdaftar yang mendaftar sendiri; acc di sini sebelum mereka bisa online.
          Tarif per zona bisa diubah kapan saja — order lama tetap memakai tarif saat order dibuat.
        </p>
      </div>

      <Kartu>
        <h2 className="font-extrabold text-emerald-950">💰 Tarif per Zona</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {data.tarif.map((t: any) => (
            <form key={t.zona} className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-100" onSubmit={(e) => {
              e.preventDefault();
              aksi(
                () => api("/api/admin/ojek", { method: "PATCH", body: JSON.stringify({ aksi: "TARIF", zona: t.zona, nominal: Number(tarifForm[t.zona] ?? t.nominal) }) }),
                `Tarif ${t.label} diperbarui.`,
              );
            }}>
              <p className="text-sm font-semibold text-slate-600">{t.label}</p>
              <p className="text-xl font-extrabold text-orange-600">{rupiah(t.nominal)}</p>
              <div className="mt-2 flex gap-1.5">
                <input className="input !py-2" type="number" min={0} step={500}
                  value={tarifForm[t.zona] ?? String(t.nominal)}
                  onChange={(e) => setTarifForm({ ...tarifForm, [t.zona]: e.target.value })} />
                <button className="btn shrink-0 !px-3 !py-2 text-sm">Simpan</button>
              </div>
            </form>
          ))}
        </div>
      </Kartu>

      <h2 className="mt-6 mb-3 text-lg font-extrabold text-emerald-950">🏍️ Driver ({data.driver.length})</h2>
      {data.driver.length === 0 ? (
        <Kartu><p className="text-sm text-slate-500">Belum ada warga yang mendaftar jadi driver. Ajak warga lewat Portal Warga → menu Ojek → Daftar Jadi Driver.</p></Kartu>
      ) : (
        <ul className="space-y-3">
          {data.driver.map((d: any) => (
            <li key={d.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  {d.fotoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={d.fotoUrl} alt={d.nama} className="h-14 w-14 shrink-0 rounded-2xl object-cover" />
                  ) : (
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-xl font-extrabold text-white" aria-hidden>
                      {d.nama.trim().charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="font-extrabold text-emerald-950">
                      {d.status === "AKTIF" && d.online && <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-green-500" aria-label="online" />}
                      {d.nama}
                    </p>
                    <p className="text-sm text-slate-600">{d.motor} · {d.platNomor} · 📍 {d.dusun} RT {d.rt}/RW {d.rw}</p>
                    <p className="text-xs text-slate-400">
                      NIK <span className="font-mono">{d.nik}</span> ·{" "}
                      <a href={linkWa(d.noWa)} target="_blank" rel="noreferrer" className="font-bold text-[#178a44] hover:underline">💬 {d.noWa}</a>
                      {" "}· daftar {tanggalWaktu(d.createdAt)}
                      {d.status === "AKTIF" ? (d.online ? " · ONLINE" : " · offline") : ""}
                    </p>
                    {d.catatanAdmin && <p className="mt-1 text-xs font-semibold text-red-700">Catatan: {d.catatanAdmin}</p>}
                  </div>
                </div>
                <StatusBadge status={d.status} />
              </div>
              <div className="mt-3 grid gap-2">
                {(d.status === "MENUNGGU" || d.status === "AKTIF") && (
                  <input className="input" placeholder="Alasan bila menolak/menonaktifkan (wajib untuk Tolak)"
                    value={alasan[d.id] ?? ""} onChange={(e) => setAlasan({ ...alasan, [d.id]: e.target.value })} />
                )}
                <div className="flex flex-wrap gap-2">
                  {d.status === "MENUNGGU" && (
                    <>
                      <button className="min-h-11 flex-1 rounded-xl bg-teal-700 px-4 py-2.5 font-extrabold text-white transition active:scale-[0.98]"
                        onClick={() => aksi(() => api("/api/admin/ojek", { method: "PATCH", body: JSON.stringify({ id: d.id, aksi: "TERIMA" }) }), `${d.nama} di-acc jadi driver. Ia bisa online dari Portal Warga.`)}>
                        ✅ Acc Driver
                      </button>
                      <button className="min-h-11 flex-1 rounded-xl bg-red-600 px-4 py-2.5 font-extrabold text-white transition active:scale-[0.98]"
                        onClick={() => {
                          if ((alasan[d.id] ?? "").trim().length < 3) { setPesan("Menolak driver wajib pakai alasan."); return; }
                          aksi(() => api("/api/admin/ojek", { method: "PATCH", body: JSON.stringify({ id: d.id, aksi: "TOLAK", alasan: alasan[d.id] }) }), "Pendaftaran driver ditolak dengan alasan.");
                        }}>
                        ✕ Tolak
                      </button>
                    </>
                  )}
                  {d.status === "AKTIF" && (
                    <button className="min-h-11 rounded-xl bg-red-50 px-4 py-2.5 font-bold text-red-700 ring-1 ring-red-100 transition active:scale-95"
                      onClick={() => aksi(() => api("/api/admin/ojek", { method: "PATCH", body: JSON.stringify({ id: d.id, aksi: "NONAKTIF", alasan: alasan[d.id] }) }), "Driver dinonaktifkan dan dipaksa offline.")}>
                      Nonaktifkan Driver
                    </button>
                  )}
                  {(d.status === "NONAKTIF" || d.status === "DITOLAK") && (
                    <button className="min-h-11 rounded-xl bg-teal-50 px-4 py-2.5 font-bold text-teal-800 ring-1 ring-teal-100 transition active:scale-95"
                      onClick={() => aksi(() => api("/api/admin/ojek", { method: "PATCH", body: JSON.stringify({ id: d.id, aksi: "AKTIFKAN" }) }), "Driver diaktifkan kembali.")}>
                      Aktifkan Kembali
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-6 mb-3 text-lg font-extrabold text-emerald-950">🧾 Order Terbaru ({data.order.length})</h2>
      {data.order.length === 0 ? (
        <Kartu><p className="text-sm text-slate-500">Belum ada order ojek.</p></Kartu>
      ) : (
        <ul className="space-y-3">
          {data.order.map((o: any) => (
            <KartuOrderOjek key={o.id} o={o} aksi={
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                <span>Pemesan: <strong>{o.namaPemesan}</strong></span>
                <a href={linkWa(o.noWaPemesan)} target="_blank" rel="noreferrer" className="font-bold text-[#178a44] hover:underline">💬 {o.noWaPemesan}</a>
                {!["SELESAI", "BATAL"].includes(o.status) && (
                  <button className="ml-auto rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700 ring-1 ring-red-100 transition active:scale-95"
                    onClick={() => {
                      if (!window.confirm(`Batalkan order ${o.kodeTiket}?`)) return;
                      aksi(() => api("/api/admin/ojek", { method: "PATCH", body: JSON.stringify({ id: o.id, aksi: "BATAL_ORDER" }) }), "Order dibatalkan admin.");
                    }}>
                    Batalkan Order
                  </button>
                )}
              </div>
            } />
          ))}
        </ul>
      )}
    </ShellAdmin>
  );
}
