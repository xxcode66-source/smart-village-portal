"use client";
import { useEffect, useState } from "react";
import { ShellAdmin, Kartu, Loading, ErrorBox, StatusBadge, PesanSukses, ModalGambarZoom, api } from "@/components/ui";
import { tanggalWaktu } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
const IKON_KATEGORI: Record<string, string> = {
  Infrastruktur: "🚧", Keamanan: "🛡️", Kebersihan: "🧹", Pelayanan: "🛎️", Bansos: "🤝", Lainnya: "📣",
};

export default function LaporanPage() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [filter, setFilter] = useState("SEMUA");
  const [tanggapan, setTanggapan] = useState<Record<number, string>>({});
  const [fotoZoom, setFotoZoom] = useState<any>(null);

  async function muat() {
    try { setData(await api("/api/laporan")); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); }
  }
  useEffect(() => { muat(); }, []);

  async function ubah(l: any, status: string) {
    setPesan("");
    try {
      await api("/api/laporan", { method: "PATCH", body: JSON.stringify({ id: l.id, status, tanggapan: tanggapan[l.id] ?? l.tanggapan ?? "" }) });
      setPesan(`Laporan "${l.judul}" -> ${status}. Warga bisa melihat tanggapannya di Portal Warga.`);
      muat();
    } catch (e) { setPesan(e instanceof Error ? e.message : "Gagal memperbarui."); }
  }

  const daftar = (data?.laporan ?? []).filter((l: any) => filter === "SEMUA" || l.status === filter);
  const baru = (data?.laporan ?? []).filter((l: any) => l.status === "BARU").length;

  return (
    <ShellAdmin judul="Laporan & Pengaduan Warga">
      <PesanSukses pesan={pesan} />
      {error && <ErrorBox pesan={error} />}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {["SEMUA", "BARU", "DIPROSES", "SELESAI", "DITOLAK"].map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${filter === f ? "bg-teal-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
            {f === "SEMUA" ? "Semua" : f}{f !== "SEMUA" && data ? ` (${data.laporan.filter((l: any) => l.status === f).length})` : ""}
          </button>
        ))}
        {baru > 0 && <span className="badge bg-sky-100 text-sky-800">{baru} laporan baru menunggu tanggapan</span>}
      </div>
      {!data && !error && <Loading />}
      {data && daftar.length === 0 && <Kartu><p className="text-sm text-slate-500">Tidak ada laporan pada filter ini.</p></Kartu>}
      <div className="space-y-4">
        {daftar.map((l: any) => (
          <article key={l.id} className={`overflow-hidden rounded-3xl border bg-white shadow-sm ${l.status === "BARU" ? "border-sky-300 ring-1 ring-sky-200" : "border-slate-200"}`}>
            <header className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 ${l.status === "BARU" ? "bg-sky-50" : "bg-slate-50"}`}>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-xl shadow-sm ring-1 ring-slate-200" aria-hidden>
                {IKON_KATEGORI[l.kategori] ?? "📣"}
              </div>
              <div className="min-w-44 flex-1">
                <p className="text-[11px] font-bold tracking-wide text-teal-700 uppercase">{l.kategori}</p>
                <h3 className="text-lg leading-tight font-extrabold text-emerald-950">{l.judul}</h3>
              </div>
              <StatusBadge status={l.status} />
            </header>

            <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row">
              {l.fotoGambar ? (
                <button type="button" onClick={() => setFotoZoom(l)} title="Ketuk untuk zoom foto laporan"
                  className="relative shrink-0 self-start overflow-hidden rounded-2xl border border-slate-200 transition active:scale-[0.98]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.fotoGambar} alt={`Foto laporan: ${l.judul}`} className="h-40 w-full object-cover sm:w-44" />
                  <span className="absolute inset-x-0 bottom-0 bg-black/55 py-1 text-center text-[11px] font-bold text-white">🔍 Ketuk untuk zoom</span>
                </button>
              ) : (
                <div className="flex h-40 w-full shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-center text-xs font-semibold text-slate-400 sm:w-44">
                  <span className="text-3xl" aria-hidden>📷</span>
                  Tanpa foto
                  <span className="px-2 font-normal">foto memang opsional untuk warga</span>
                </div>
              )}
              <div className="min-w-0 flex-1">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  <div><dt className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">Pelapor</dt>
                    <dd className="mt-0.5 font-semibold text-slate-800">{l.namaPelapor}</dd></div>
                  <div><dt className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">NIK</dt>
                    <dd className="mt-0.5 font-mono text-[13px] font-semibold text-slate-800">{l.nikPelapor}</dd></div>
                  <div><dt className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">Waktu Lapor</dt>
                    <dd className="mt-0.5 font-semibold text-slate-800">{tanggalWaktu(l.createdAt)}</dd></div>
                  <div><dt className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">Lokasi</dt>
                    <dd className="mt-0.5 font-semibold text-slate-800">{l.lokasi ? `📍 ${l.lokasi}` : "—"}</dd></div>
                </dl>
                <blockquote className="mt-4 rounded-2xl border-l-4 border-sky-500 bg-sky-50/70 px-4 py-3 text-sm leading-relaxed text-slate-700">
                  <span className="mb-0.5 block text-[11px] font-bold tracking-wide text-sky-700 uppercase">Isi laporan warga</span>
                  {l.isi}
                </blockquote>
                {l.tanggapan && (
                  <p className="mt-3 rounded-2xl bg-teal-50 px-4 py-3 text-sm text-teal-900">
                    <span className="mb-0.5 block text-[11px] font-bold tracking-wide text-teal-700 uppercase">Tanggapan desa (terlihat warga)</span>
                    {l.tanggapan}
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4">
              <label className="label">Tanggapan untuk warga</label>
              <textarea className="input bg-white" rows={2} placeholder="mis. Sudah kami jadwalkan perbaikan minggu ini, terima kasih laporannya…"
                value={tanggapan[l.id] ?? l.tanggapan ?? ""}
                onChange={(e) => setTanggapan({ ...tanggapan, [l.id]: e.target.value })} />
              <div className="mt-3 grid grid-cols-3 gap-2">
                <button className="btn-amber !py-3" onClick={() => ubah(l, "DIPROSES")}>⏳ Diproses</button>
                <button className="btn !py-3" onClick={() => ubah(l, "SELESAI")}>✅ Selesai</button>
                <button className="btn-merah !py-3" onClick={() => ubah(l, "DITOLAK")}>Tolak</button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {fotoZoom && (
        <ModalGambarZoom src={fotoZoom.fotoGambar} judul={fotoZoom.judul}
          keterangan={`${fotoZoom.namaPelapor} · ${tanggalWaktu(fotoZoom.createdAt)}${fotoZoom.lokasi ? ` · 📍 ${fotoZoom.lokasi}` : ""}`}
          onClose={() => setFotoZoom(null)} />
      )}
    </ShellAdmin>
  );
}
