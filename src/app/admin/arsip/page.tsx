"use client";
import { useEffect, useState } from "react";
import { ShellAdmin, Kartu, Loading, ErrorBox, api } from "@/components/ui";
import { tanggal } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
const KATEGORI = ["PERDES", "APBDes", "LKPJ", "BERITA_ACARA", "TANAH_LETTER_C", "LAINNYA"];

export default function ArsipPage() {
  const [q, setQ] = useState("");
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");

  async function muat(query = "") {
    try { setData(await api(`/api/arsip?q=${encodeURIComponent(query)}`)); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); }
  }
  useEffect(() => { muat(); }, []);

  async function unggah(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setPesan("");
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/arsip", { method: "POST", body: form });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setPesan("Dokumen arsip tersimpan.");
      e.currentTarget.reset();
      muat(q);
    } catch (err) { setPesan(err instanceof Error ? err.message : "Gagal mengunggah."); }
  }

  return (
    <ShellAdmin judul="E-Arsip Desa">
      {pesan && <p className="mb-4 rounded-xl bg-teal-50 p-3 text-sm text-teal-900">{pesan}</p>}
      {error && <ErrorBox pesan={error} />}
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-2"><Kartu>
          <h2 className="font-bold">Unggah Dokumen</h2>
          <form onSubmit={unggah} className="mt-3 grid gap-3">
            <div><label className="label">Judul Dokumen</label><input name="judulDokumen" className="input" required /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Kategori</label><select name="kategori" className="input">{KATEGORI.map((k) => <option key={k}>{k}</option>)}</select></div>
              <div><label className="label">Tahun</label><input name="tahun" type="number" className="input" defaultValue={new Date().getFullYear()} required /></div>
            </div>
            <div><label className="label">Nomor Dokumen</label><input name="nomorDokumen" className="input" /></div>
            <div><label className="label">Tags (pisah koma)</label><input name="tags" className="input" placeholder="apbdes, musdes" /></div>
            <div><label className="label">File (PDF/gambar/Office, maks 10 MB)</label><input name="file" type="file" className="input" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx" /></div>
            <button className="btn">Simpan Arsip</button>
          </form>
        </Kartu></div>
        <div className="lg:col-span-3">
          <form onSubmit={(e) => { e.preventDefault(); muat(q); }} className="mb-4 flex gap-2">
            <input className="input" placeholder="Cari judul, nomor, tags…" value={q} onChange={(e) => setQ(e.target.value)} />
            <button className="btn shrink-0">Cari</button>
          </form>
          {!data && !error && <Loading />}
          <div className="space-y-3">
            {data?.arsip.map((a: any) => (
              <Kartu key={a.id}>
                <span className="badge bg-amber-100 text-amber-800">{a.kategori.replaceAll("_", " ")}</span>
                <h3 className="mt-2 font-bold">{a.judulDokumen}</h3>
                <p className="text-sm text-slate-500">{a.nomorDokumen ?? "-"} · {a.tahun} · {tanggal(a.createdAt)}{a.tags ? ` · ${a.tags}` : ""}</p>
                <a href={a.fileUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-teal-700">Buka / Pratinjau Dokumen →</a>
              </Kartu>
            ))}
            {data && data.arsip.length === 0 && <Kartu><p className="text-sm text-slate-500">Belum ada arsip cocok.</p></Kartu>}
          </div>
        </div>
      </div>
    </ShellAdmin>
  );
}
