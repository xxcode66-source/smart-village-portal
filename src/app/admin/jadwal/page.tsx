"use client";
import { useEffect, useState } from "react";
import { ShellAdmin, Kartu, Loading, ErrorBox, api } from "@/components/ui";
import { tanggalWaktu } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
const KATEGORI = ["RAPAT_DESA", "MUSYAWARAH", "POSYANDU", "KEGIATAN_WARGA", "TENGGAT_SK"];

export default function JadwalPage() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [form, setForm] = useState({ judulKegiatan: "", kategori: KATEGORI[0], tanggalMulai: "", lokasi: "", penanggungJawab: "", deskripsi: "", isPublik: true });

  async function muat() {
    try { setData(await api("/api/jadwal")); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); }
  }
  useEffect(() => { muat(); }, []);

  async function tambah(e: React.FormEvent) {
    e.preventDefault(); setPesan("");
    try {
      await api("/api/jadwal", { method: "POST", body: JSON.stringify(form) });
      setPesan("Jadwal tersimpan" + (form.isPublik ? " dan tampil di portal publik." : " (internal)."));
      setForm({ ...form, judulKegiatan: "", lokasi: "", deskripsi: "" });
      muat();
    } catch (err) { setPesan(err instanceof Error ? err.message : "Gagal menyimpan."); }
  }

  return (
    <ShellAdmin judul="Jadwal Kegiatan Desa">
      {pesan && <p className="mb-4 rounded-xl bg-teal-50 p-3 text-sm text-teal-900">{pesan}</p>}
      {error && <ErrorBox pesan={error} />}
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-2"><Kartu>
          <h2 className="font-bold">Tambah Kegiatan</h2>
          <form onSubmit={tambah} className="mt-3 grid gap-3">
            <div><label className="label">Judul Kegiatan</label><input className="input" value={form.judulKegiatan} onChange={(e) => setForm({ ...form, judulKegiatan: e.target.value })} required /></div>
            <div><label className="label">Kategori</label><select className="input" value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value })}>{KATEGORI.map((k) => <option key={k}>{k}</option>)}</select></div>
            <div><label className="label">Tanggal & Waktu Mulai</label><input type="datetime-local" className="input" value={form.tanggalMulai} onChange={(e) => setForm({ ...form, tanggalMulai: e.target.value })} required /></div>
            <div><label className="label">Lokasi</label><input className="input" value={form.lokasi} onChange={(e) => setForm({ ...form, lokasi: e.target.value })} required /></div>
            <div><label className="label">Penanggung Jawab</label><input className="input" value={form.penanggungJawab} onChange={(e) => setForm({ ...form, penanggungJawab: e.target.value })} required /></div>
            <div><label className="label">Deskripsi</label><textarea className="input" rows={2} value={form.deskripsi} onChange={(e) => setForm({ ...form, deskripsi: e.target.value })} /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isPublik} onChange={(e) => setForm({ ...form, isPublik: e.target.checked })} /> Tampilkan di portal publik</label>
            <button className="btn">Simpan Jadwal</button>
          </form>
        </Kartu></div>
        <div className="space-y-3 lg:col-span-3">
          {!data && !error && <Loading />}
          {data?.jadwal.map((j: any) => (
            <Kartu key={j.id}>
              <span className="badge bg-teal-100 text-teal-800">{j.kategori.replaceAll("_", " ")}</span>
              {!j.isPublik && <span className="badge ml-2 bg-slate-200 text-slate-600">Internal</span>}
              <h3 className="mt-2 font-bold">{j.judulKegiatan}</h3>
              <p className="text-sm text-slate-500">{tanggalWaktu(j.tanggalMulai)} · {j.lokasi} · PJ: {j.penanggungJawab}</p>
              {j.deskripsi && <p className="mt-1 text-sm">{j.deskripsi}</p>}
            </Kartu>
          ))}
          {data && data.jadwal.length === 0 && <Kartu><p className="text-sm text-slate-500">Belum ada jadwal.</p></Kartu>}
        </div>
      </div>
    </ShellAdmin>
  );
}
