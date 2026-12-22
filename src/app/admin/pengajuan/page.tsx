"use client";
import { useEffect, useState } from "react";
import { ShellAdmin, Kartu, Loading, ErrorBox, StatusBadge, api } from "@/components/ui";
import { tanggal } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function PengajuanPage() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");

  async function muat() {
    try { setData(await api("/api/pengajuan")); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); }
  }
  useEffect(() => { muat(); }, []);

  async function putuskan(id: number, status: string) {
    setPesan("");
    try {
      await api("/api/pengajuan", { method: "PATCH", body: JSON.stringify({ id, status }) });
      setPesan(status === "DISETUJUI" ? "Disetujui — data penduduk langsung diperbarui." : "Pengajuan ditolak.");
      muat();
    } catch (err) { setPesan(err instanceof Error ? err.message : "Gagal memproses."); }
  }

  return (
    <ShellAdmin judul="Pengajuan Perubahan Data">
      {pesan && <p className="mb-4 rounded-xl bg-teal-50 p-3 text-sm text-teal-900">{pesan}</p>}
      {error && <ErrorBox pesan={error} />}
      {!data && !error && <Loading />}
      <div className="space-y-3">
        {data?.pengajuan.map((x: any) => (
          <Kartu key={x.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-bold">{x.penduduk.namaLengkap} <span className="font-mono text-xs font-normal text-slate-500">({x.penduduk.nik})</span></h3>
                <p className="text-sm text-slate-500">{x.penduduk.dusun} RT {x.penduduk.rt}/RW {x.penduduk.rw} · diajukan {x.diajukanOleh} · {tanggal(x.createdAt)}</p>
                <p className="mt-2 text-sm"><strong>Perubahan:</strong> {Object.entries(x.dataPerubahanJson ?? {}).map(([k, v]) => `${k} → ${v}`).join("; ")}</p>
                <p className="text-sm"><strong>Alasan:</strong> {x.alasan}</p>
              </div>
              <StatusBadge status={x.status} />
            </div>
            {x.status === "PENDING" && data.role === "RT" && (
              <p className="mt-3 text-xs font-semibold text-sky-700">Menunggu keputusan perangkat desa — RT hanya mengajukan & memantau.</p>
            )}
            {x.status === "PENDING" && data.role !== "RT" && (
              <div className="mt-3 flex gap-2">
                <button className="btn !px-3 !py-1.5 text-xs" onClick={() => putuskan(x.id, "DISETUJUI")}>Setujui & Terapkan</button>
                <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => putuskan(x.id, "DITOLAK")}>Tolak</button>
              </div>
            )}
          </Kartu>
        ))}
        {data && data.pengajuan.length === 0 && <Kartu><p className="text-sm text-slate-500">Tidak ada pengajuan di wilayah akses Anda.</p></Kartu>}
      </div>
    </ShellAdmin>
  );
}
