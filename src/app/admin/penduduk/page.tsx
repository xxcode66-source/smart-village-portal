"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ShellAdmin, Loading, ErrorBox, StatusBadge, api } from "@/components/ui";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function PendudukPage() {
  const [q, setQ] = useState("");
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [tampilForm, setTampilForm] = useState(false);
  const [hasilImport, setHasilImport] = useState<any>(null);
  const [mengimpor, setMengimpor] = useState(false);
  const [form, setForm] = useState({ nik: "", noKk: "", namaLengkap: "", tempatLahir: "", tanggalLahir: "", jenisKelamin: "Laki-laki", pekerjaan: "", dusun: "", rw: "", rt: "", alamatLengkap: "" });

  async function tambah(e: React.FormEvent) {
    e.preventDefault(); setPesan("");
    try {
      await api("/api/penduduk", { method: "POST", body: JSON.stringify(form) });
      setPesan(`Penduduk ${form.namaLengkap} tersimpan.`);
      setTampilForm(false);
      muat();
    } catch (err) { setPesan(err instanceof Error ? err.message : "Gagal menyimpan."); }
  }

  async function imporCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMengimpor(true); setHasilImport(null); setPesan("");
    try {
      const csv = await file.text();
      const hasil = await api("/api/penduduk/import", { method: "POST", body: JSON.stringify({ csv }) });
      setHasilImport(hasil);
      muat();
    } catch (err) { setPesan(err instanceof Error ? err.message : "Import gagal."); }
    finally { setMengimpor(false); }
  }

  async function muat(query = "") {
    try { setData(await api(`/api/penduduk?q=${encodeURIComponent(query)}`)); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); }
  }
  useEffect(() => { muat(); }, []);

  return (
    <ShellAdmin judul="Data Penduduk">
      <form onSubmit={(e) => { e.preventDefault(); muat(q); }} className="mb-4 flex gap-2">
        <input className="input" placeholder="Cari NIK, nama, atau No. KK…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn shrink-0">Cari</button>
      </form>
      <div className="card mb-4">
        <h2 className="font-bold text-emerald-950">Import / Export CSV (siap data asli)</h2>
        <p className="mt-1 text-sm text-slate-600">Unduh template, isi di Excel (kolom NIK/No. KK formatkan sebagai <strong>Text</strong> agar 16 digit tidak rusak), simpan sebagai CSV, lalu upload. Maks 500 baris per file. Baris bermasalah dilewati dan dilaporkan — data lama tidak ditimpa.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a className="btn-ghost" href="/api/penduduk/import">⬇ Template CSV</a>
          <label className="btn cursor-pointer">
            {mengimpor ? "Mengimpor…" : "⬆ Import CSV Penduduk"}
            <input type="file" accept=".csv,text/csv" className="hidden" onChange={imporCsv} disabled={mengimpor} />
          </label>
          <a className="btn-ghost" href="/api/penduduk/export">⬇ Export CSV (wilayah saya)</a>
        </div>
        {hasilImport && (
          <div className="mt-3 rounded-xl bg-teal-50 p-3 text-sm text-teal-950">
            <p><strong>{hasilImport.berhasil}</strong> dari {hasilImport.total} baris berhasil diimpor, <strong>{hasilImport.dilewati}</strong> dilewati.</p>
            {hasilImport.gagal?.length > 0 && (
              <ul className="mt-2 max-h-48 list-disc overflow-y-auto pl-5">
                {hasilImport.gagal.map((g: any, i: number) => (
                  <li key={i}>Baris {g.baris} (NIK {g.nik}): {g.alasan}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      <div className="mb-4">
        <button className="btn-ghost" onClick={() => setTampilForm(!tampilForm)}>{tampilForm ? "Tutup Form" : "+ Tambah Penduduk (Super Admin/Kadus)"}</button>
        {pesan && <p className="mt-3 rounded-xl bg-teal-50 p-3 text-sm text-teal-900">{pesan}</p>}
        {tampilForm && (
          <form onSubmit={tambah} className="card mt-3 grid gap-3 sm:grid-cols-3">
            {([["nik", "NIK 16 digit"], ["noKk", "No. KK 16 digit"], ["namaLengkap", "Nama Lengkap"], ["tempatLahir", "Tempat Lahir"], ["pekerjaan", "Pekerjaan"], ["dusun", "Dusun"], ["rw", "RW"], ["rt", "RT"], ["alamatLengkap", "Alamat Lengkap"]] as const).map(([f, label]) => (
              <div key={f}><label className="label">{label}</label><input className="input" value={form[f]} onChange={(e) => setForm({ ...form, [f]: e.target.value })} required={f !== "pekerjaan"} /></div>
            ))}
            <div><label className="label">Tanggal Lahir</label><input type="date" className="input" value={form.tanggalLahir} onChange={(e) => setForm({ ...form, tanggalLahir: e.target.value })} required /></div>
            <div><label className="label">Jenis Kelamin</label><select className="input" value={form.jenisKelamin} onChange={(e) => setForm({ ...form, jenisKelamin: e.target.value })}><option>Laki-laki</option><option>Perempuan</option></select></div>
            <div className="flex items-end"><button className="btn w-full">Simpan Penduduk</button></div>
          </form>
        )}
      </div>
      {error && <ErrorBox pesan={error} />}
      {!data && !error && <Loading />}
      {data && (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-xs tracking-wide text-slate-500 uppercase"><tr><th className="p-3">Nama</th><th className="p-3">NIK</th><th className="p-3">Wilayah</th><th className="p-3">Pekerjaan</th><th className="p-3">Status</th><th className="p-3"></th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.penduduk.map((p: any) => (
                <tr key={p.nik} className="hover:bg-teal-50/50">
                  <td className="p-3 font-semibold">{p.namaLengkap}</td><td className="p-3 font-mono text-xs">{p.nik}</td>
                  <td className="p-3">{p.dusun} RT {p.rt}/RW {p.rw}</td><td className="p-3">{p.pekerjaan}</td>
                  <td className="p-3"><StatusBadge status={p.statusPenduduk} /></td>
                  <td className="p-3"><Link href={`/admin/penduduk/${p.nik}`} className="font-semibold text-teal-700">360° →</Link></td>
                </tr>
              ))}
              {data.penduduk.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-slate-500">Tidak ada penduduk cocok di wilayah akses Anda.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </ShellAdmin>
  );
}
