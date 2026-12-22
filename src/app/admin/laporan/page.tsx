"use client";
import { useEffect, useState } from "react";
import { ShellAdmin, Kartu, Loading, ErrorBox, StatusBadge, PesanSukses, ModalGambarZoom, api } from "@/components/ui";
import { tanggalWaktu } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
const IKON_KATEGORI: Record<string, string> = {
  Infrastruktur: "🚧", Keamanan: "🛡️", Kebersihan: "🧹", Pelayanan: "🛎️", Bansos: "🤝", Lainnya: "📣",
};
const ROLE_WILAYAH = ["RT", "RW", "KADUS"];

/**
 * Laporan warga (v9.1): kartu menyesuaikan LEBAR KOLOM-nya (container query),
 * bukan lebar layar. Di backend RT/RW/Kadus kolomnya sempit ala HP Android
 * (maks 430px, walau dibuka di laptop) -> kartu satu kolom: foto lebar penuh,
 * detail berlabel bertumpuk, tombol besar buat jempol. Di admin desa yang
 * lebar -> foto di samping detail seperti semula.
 */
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
  const role = data?.role ?? "";
  const petugasWilayah = ROLE_WILAYAH.includes(role);
  const labelWilayah = data?.wilayah
    ? [data.wilayah.dusun, data.wilayah.rw ? `RW ${data.wilayah.rw}` : null, data.wilayah.rt ? `RT ${data.wilayah.rt}` : null].filter(Boolean).join(" · ")
    : "";
  const judul = role === "RT" ? "Laporan Warga RT Saya"
    : role === "RW" ? "Laporan Warga RW Saya"
    : role === "KADUS" ? "Laporan Warga Dusun Saya"
    : "Laporan & Pengaduan Warga";

  return (
    <ShellAdmin judul={judul}>
      <PesanSukses pesan={pesan} />
      {error && <ErrorBox pesan={error} />}

      {petugasWilayah && (
        <div className="mb-4 rounded-3xl bg-gradient-to-br from-emerald-900 to-teal-700 p-4 text-white">
          <p className="text-sm text-teal-100">📣 Laporan masyarakat {labelWilayah || "wilayah Anda"}</p>
          <p className="mt-1 text-lg leading-snug font-extrabold">
            {baru > 0 ? `${baru} laporan baru menunggu tanggapan Anda` : "Tidak ada laporan baru. 🎉"}
          </p>
          <p className="mt-1 text-sm text-teal-50">
            Ketuk foto untuk zoom. Isi tanggapan, lalu tandai Diproses / Selesai — warga melihatnya di Portal Warga.
          </p>
        </div>
      )}

      {/* Chip filter: satu baris bisa digeser di HP, tidak menumpuk. */}
      <div className="tanpa-scrollbar -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
        {["SEMUA", "BARU", "DIPROSES", "SELESAI", "DITOLAK"].map((f) => (
          <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f}
            className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-bold whitespace-nowrap transition active:scale-95 ${filter === f ? "bg-teal-700 text-white shadow-sm" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
            {f === "SEMUA" ? "Semua" : f}{data ? ` (${f === "SEMUA" ? data.laporan.length : data.laporan.filter((l: any) => l.status === f).length})` : ""}
          </button>
        ))}
      </div>
      {!petugasWilayah && baru > 0 && (
        <p className="mb-4"><span className="badge bg-sky-100 text-sky-800">{baru} laporan baru menunggu tanggapan</span></p>
      )}

      {!data && !error && <Loading />}
      {data && daftar.length === 0 && (
        <Kartu>
          <p className="text-center text-3xl" aria-hidden>📭</p>
          <p className="mt-2 text-center text-sm text-slate-500">
            {filter === "SEMUA"
              ? petugasWilayah ? "Belum ada laporan dari warga wilayah Anda." : "Belum ada laporan warga."
              : `Tidak ada laporan berstatus ${filter}.`}
          </p>
        </Kartu>
      )}

      <div className="@container space-y-4">
        {daftar.map((l: any) => {
          const final = ["SELESAI", "DITOLAK"].includes(l.status);
          return (
          <article key={l.id} className={`overflow-hidden rounded-3xl border bg-white shadow-sm ${l.status === "BARU" ? "border-sky-300 ring-1 ring-sky-200" : "border-slate-200"}`}>
            <header className={`flex items-start gap-3 px-4 py-3.5 @2xl:px-5 @2xl:py-4 ${l.status === "BARU" ? "bg-sky-50" : "bg-slate-50"}`}>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-xl shadow-sm ring-1 ring-slate-200" aria-hidden>
                {IKON_KATEGORI[l.kategori] ?? "📣"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold tracking-wide text-teal-700 uppercase">{l.kategori}</p>
                <h3 className="text-base leading-tight font-extrabold break-words text-emerald-950 @2xl:text-lg">{l.judul}</h3>
                <p className="mt-1 text-xs text-slate-500">{l.namaPelapor} · {tanggalWaktu(l.createdAt)}</p>
              </div>
              <StatusBadge status={l.status} />
            </header>

            <div className="flex flex-col gap-4 px-4 py-4 @2xl:flex-row @2xl:px-5">
              {l.fotoGambar ? (
                <button type="button" onClick={() => setFotoZoom(l)} title="Ketuk untuk zoom foto laporan"
                  className="relative w-full shrink-0 self-start overflow-hidden rounded-2xl border border-slate-200 transition active:scale-[0.98] @2xl:w-44">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.fotoGambar} alt={`Foto laporan: ${l.judul}`} className="h-48 w-full object-cover @2xl:h-40" />
                  <span className="absolute inset-x-0 bottom-0 bg-black/55 py-1.5 text-center text-[11px] font-bold text-white">🔍 Ketuk untuk zoom</span>
                </button>
              ) : (
                <div className="flex w-full shrink-0 items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-center text-xs font-semibold text-slate-400 @2xl:h-40 @2xl:w-44 @2xl:flex-col">
                  <span className="text-2xl" aria-hidden>📷</span>
                  <span>Tanpa foto <span className="font-normal">(foto memang opsional untuk warga)</span></span>
                </div>
              )}

              <div className="min-w-0 flex-1">
                {/* HP: label di kiri, isi di kanan, satu kolom. Lebar: grid 2 kolom. */}
                <dl className="divide-y divide-slate-100 text-sm @2xl:grid @2xl:grid-cols-2 @2xl:gap-x-4 @2xl:gap-y-3 @2xl:divide-y-0">
                  {[
                    ["Pelapor", l.namaPelapor],
                    ["NIK", l.nikPelapor],
                    ["Waktu Lapor", tanggalWaktu(l.createdAt)],
                    ["Lokasi", l.lokasi ? `📍 ${l.lokasi}` : "—"],
                  ].map(([label, isi]) => (
                    <div key={label} className="flex items-baseline justify-between gap-3 py-2 first:pt-0 @2xl:block @2xl:py-0">
                      <dt className="shrink-0 text-[11px] font-bold tracking-wide text-slate-400 uppercase">{label}</dt>
                      <dd className={`min-w-0 text-right font-semibold break-words text-slate-800 @2xl:mt-0.5 @2xl:text-left ${label === "NIK" ? "font-mono text-[13px] break-all" : ""}`}>{isi}</dd>
                    </div>
                  ))}
                </dl>
                <blockquote className="mt-3 rounded-2xl border-l-4 border-sky-500 bg-sky-50/70 px-4 py-3 text-sm leading-relaxed break-words text-slate-700">
                  <span className="mb-0.5 block text-[11px] font-bold tracking-wide text-sky-700 uppercase">Isi laporan warga</span>
                  {l.isi}
                </blockquote>
                {l.tanggapan && (
                  <p className="mt-3 rounded-2xl bg-teal-50 px-4 py-3 text-sm break-words text-teal-900">
                    <span className="mb-0.5 block text-[11px] font-bold tracking-wide text-teal-700 uppercase">Tanggapan desa (terlihat warga)</span>
                    {l.tanggapan}
                  </p>
                )}
              </div>
            </div>

            {final ? (
              <p className="border-t border-slate-100 bg-slate-50/70 px-4 py-3.5 text-center text-xs font-semibold text-slate-500 @2xl:px-5">
                {l.status === "SELESAI" ? "✅ Laporan ini sudah selesai (final)." : "✕ Laporan ini ditolak (final)."} Warga bisa membuat laporan baru bila masalahnya muncul lagi.
              </p>
            ) : (
              <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-4 @2xl:px-5">
                <label className="label" htmlFor={`tanggapan-${l.id}`}>Tanggapan untuk warga</label>
                <textarea id={`tanggapan-${l.id}`} className="input bg-white" rows={2} placeholder="mis. Sudah kami jadwalkan perbaikan minggu ini, terima kasih laporannya…"
                  value={tanggapan[l.id] ?? l.tanggapan ?? ""}
                  onChange={(e) => setTanggapan({ ...tanggapan, [l.id]: e.target.value })} />
                {/* HP: dua aksi utama besar berdampingan, Tolak lebar penuh di bawahnya. */}
                <div className="mt-3 grid grid-cols-2 gap-2 @2xl:grid-cols-3">
                  <button className="btn-amber min-h-12 !py-3 text-sm" onClick={() => ubah(l, "DIPROSES")}>⏳ Diproses</button>
                  <button className="btn min-h-12 !py-3 text-sm" onClick={() => ubah(l, "SELESAI")}>✅ Selesai</button>
                  <button className="btn-merah col-span-2 min-h-12 !py-3 text-sm @2xl:col-span-1" onClick={() => ubah(l, "DITOLAK")}>✕ Tolak Laporan</button>
                </div>
                <p className="mt-2 text-center text-[11px] text-slate-400">Menolak wajib mengisi tanggapan/alasan di atas.</p>
              </div>
            )}
          </article>
          );
        })}
      </div>
      {fotoZoom && (
        <ModalGambarZoom src={fotoZoom.fotoGambar} judul={fotoZoom.judul}
          keterangan={`${fotoZoom.namaPelapor} · ${tanggalWaktu(fotoZoom.createdAt)}${fotoZoom.lokasi ? ` · 📍 ${fotoZoom.lokasi}` : ""}`}
          onClose={() => setFotoZoom(null)} />
      )}
    </ShellAdmin>
  );
}
