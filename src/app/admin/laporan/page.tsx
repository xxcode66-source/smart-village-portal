"use client";
import { useEffect, useState } from "react";
import { ShellAdmin, Kartu, Loading, ErrorBox, StatusBadge, PesanSukses, api } from "@/components/ui";
import { tanggalWaktu } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function LaporanPage() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [filter, setFilter] = useState("SEMUA");
  const [tanggapan, setTanggapan] = useState<Record<number, string>>({});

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

  return (
    <ShellAdmin judul="Laporan & Pengaduan Warga">
      <PesanSukses pesan={pesan} />
      {error && <ErrorBox pesan={error} />}
      <div className="mb-4 flex flex-wrap gap-2">
        {["SEMUA", "BARU", "DIPROSES", "SELESAI", "DITOLAK"].map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${filter === f ? "bg-teal-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
            {f}{f !== "SEMUA" && data ? ` (${data.laporan.filter((l: any) => l.status === f).length})` : ""}
          </button>
        ))}
      </div>
      {!data && !error && <Loading />}
      {data && daftar.length === 0 && <Kartu><p className="text-sm text-slate-500">Tidak ada laporan pada filter ini.</p></Kartu>}
      <div className="space-y-4">
        {daftar.map((l: any) => (
          <Kartu key={l.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="badge bg-sky-100 text-sky-800">{l.kategori}</span>
                <h3 className="mt-1.5 font-extrabold text-emerald-950">{l.judul}</h3>
                <p className="text-xs text-slate-400">{l.namaPelapor} ({l.nikPelapor}) · {tanggalWaktu(l.createdAt)}{l.lokasi ? ` · 📍 ${l.lokasi}` : ""}</p>
              </div>
              <StatusBadge status={l.status} />
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{l.isi}</p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input className="input flex-1" placeholder="Tanggapan untuk warga (terlihat di Portal Warga)…"
                value={tanggapan[l.id] ?? l.tanggapan ?? ""}
                onChange={(e) => setTanggapan({ ...tanggapan, [l.id]: e.target.value })} />
              <div className="flex shrink-0 gap-2">
                <button className="btn-ghost !px-3 !py-2 text-xs" onClick={() => ubah(l, "DIPROSES")}>Diproses</button>
                <button className="btn !px-3 !py-2 text-xs" onClick={() => ubah(l, "SELESAI")}>Selesai</button>
                <button className="btn-merah !px-3 !py-2 text-xs" onClick={() => ubah(l, "DITOLAK")}>Tolak</button>
              </div>
            </div>
          </Kartu>
        ))}
      </div>
    </ShellAdmin>
  );
}
