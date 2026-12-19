"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ShellAdmin, Loading, ErrorBox, StatusBadge, PesanSukses, api } from "@/components/ui";
import { WILAYAH, DAFTAR_DUSUN } from "@/lib/wilayah";
import { tanggal } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
const FORM_AWAL = {
  nik: "", noKk: "", namaLengkap: "", tempatLahir: "", tanggalLahir: "", jenisKelamin: "Laki-laki",
  agama: "Islam", pendidikan: "SMA", pekerjaan: "", statusPerkawinan: "Belum Kawin",
  hubunganKeluarga: "Kepala Keluarga", namaAyah: "", namaIbu: "",
  dusun: "Dusun 1", rw: "001", rt: "001", alamatLengkap: "",
};

export default function PendudukPage() {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState({ dusun: "", rw: "", rt: "", jenisKelamin: "", statusPenduduk: "", pekerjaan: "" });
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [tampilForm, setTampilForm] = useState(false);
  const [hasilImport, setHasilImport] = useState<any>(null);
  const [mengimpor, setMengimpor] = useState(false);
  const [form, setForm] = useState(FORM_AWAL);

  async function muat(query = q, f = filter) {
    const sp = new URLSearchParams();
    if (query) sp.set("q", query);
    for (const [k, v] of Object.entries(f)) if (v) sp.set(k, v);
    try { setData(await api(`/api/penduduk?${sp}`)); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); }
  }
  useEffect(() => { muat("", filter); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  function ubahFilter(patch: Partial<typeof filter>) {
    const f = { ...filter, ...patch };
    if (patch.dusun !== undefined) { f.rw = ""; f.rt = ""; }
    if (patch.rw !== undefined) { f.rt = ""; }
    setFilter(f);
    muat(q, f);
  }
  const adaFilter = q || Object.values(filter).some(Boolean);
  const rwPilihan = filter.dusun ? Object.keys(WILAYAH[filter.dusun]) : Object.values(WILAYAH).flatMap((r) => Object.keys(r));
  const rtPilihan = filter.dusun && filter.rw
    ? Array.from({ length: WILAYAH[filter.dusun][filter.rw] }, (_, i) => String(i + 1).padStart(3, "0"))
    : ["001", "002", "003", "004", "005", "006"];

  async function tambah(e: React.FormEvent) {
    e.preventDefault(); setPesan("");
    try {
      await api("/api/penduduk", { method: "POST", body: JSON.stringify(form) });
      setPesan(`Penduduk ${form.namaLengkap} tersimpan di ${form.dusun} RT ${form.rt}/RW ${form.rw}.`);
      setForm(FORM_AWAL);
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

  async function imporMonografi(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMengimpor(true); setHasilImport(null); setPesan("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/penduduk/import", { method: "POST", body: formData });
      const hasil = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(hasil.error ?? "Import monografi gagal.");
      setHasilImport(hasil);
      muat();
    } catch (err) { setPesan(err instanceof Error ? err.message : "Import monografi gagal."); }
    finally { setMengimpor(false); }
  }

  const inputForm = (f: keyof typeof FORM_AWAL, label: string, props: any = {}) => (
    <div key={f}>
      <label className="label">{label}</label>
      <input className="input" value={form[f]} onChange={(e) => setForm({ ...form, [f]: e.target.value })} {...props} />
    </div>
  );
  const selectForm = (f: keyof typeof FORM_AWAL, label: string, opsi: string[]) => (
    <div key={f}>
      <label className="label">{label}</label>
      <select className="input" value={form[f]} onChange={(e) => setForm({ ...form, [f]: e.target.value })}>
        {opsi.map((o) => <option key={o}>{o}</option>)}
      </select>
    </div>
  );

  return (
    <ShellAdmin judul="Data Penduduk">
      <PesanSukses pesan={pesan} />
      {data && (
        <p className="mb-4 text-sm text-slate-600">
          Menampilkan <strong>{data.penduduk.length}</strong> dari <strong>{data.total}</strong> penduduk
          {Object.keys(data.wilayahSaya).length > 0
            ? <> di wilayah akses Anda ({Object.entries(data.wilayahSaya).map(([k, v]) => `${k} ${v}`).join(", ")})</>
            : <> se-desa</>}
          {" "}· masuk sebagai {data.role.replaceAll("_", " ")}.
          {data.perDusun?.length > 0 && <> Per dusun: {data.perDusun.map((d: any) => `${d.dusun} ${d._count?._all ?? d.jumlah ?? ""}`).join(" · ")}</>}
        </p>
      )}

      {/* PENCARIAN + FILTER */}
      <div className="card mb-4">
        <form onSubmit={(e) => { e.preventDefault(); muat(q, filter); }} className="flex gap-2">
          <input className="input" placeholder="🔍 Cari NIK, nama, atau No. KK…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn shrink-0">Cari</button>
        </form>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <div><label className="label">Dusun</label>
            <select className="input" value={filter.dusun} onChange={(e) => ubahFilter({ dusun: e.target.value })}>
              <option value="">Semua Dusun</option>{DAFTAR_DUSUN.map((d) => <option key={d}>{d}</option>)}
            </select></div>
          <div><label className="label">RW</label>
            <select className="input" value={filter.rw} onChange={(e) => ubahFilter({ rw: e.target.value })}>
              <option value="">Semua RW</option>{[...new Set(rwPilihan)].sort().map((r) => <option key={r} value={r}>RW {r}</option>)}
            </select></div>
          <div><label className="label">RT</label>
            <select className="input" value={filter.rt} onChange={(e) => ubahFilter({ rt: e.target.value })}>
              <option value="">Semua RT</option>{rtPilihan.map((r) => <option key={r} value={r}>RT {r}</option>)}
            </select></div>
          <div><label className="label">Jenis Kelamin</label>
            <select className="input" value={filter.jenisKelamin} onChange={(e) => ubahFilter({ jenisKelamin: e.target.value })}>
              <option value="">Semua</option><option>Laki-laki</option><option>Perempuan</option>
            </select></div>
          <div><label className="label">Status Penduduk</label>
            <select className="input" value={filter.statusPenduduk} onChange={(e) => ubahFilter({ statusPenduduk: e.target.value })}>
              <option value="">Semua Status</option><option value="AKTIF">Aktif</option><option value="PINDAH">Pindah</option><option value="MENINGGAL">Meninggal</option>
            </select></div>
          <div><label className="label">Pekerjaan</label>
            <input className="input" placeholder="mis. Petani" value={filter.pekerjaan}
              onChange={(e) => setFilter({ ...filter, pekerjaan: e.target.value })}
              onBlur={() => muat(q, filter)} onKeyDown={(e) => { if (e.key === "Enter") muat(q, filter); }} /></div>
        </div>
        {/* Filter cepat histori: aktif / pindah / meninggal */}
        <div className="mt-3 flex flex-wrap gap-2">
          {([["", "Semua"], ["AKTIF", "✅ Aktif di desa"], ["PINDAH", "🚚 Pindah (ada histori)"], ["MENINGGAL", "🕊️ Meninggal (ada histori)"]] as const).map(([nilai, label]) => (
            <button key={label} onClick={() => ubahFilter({ statusPenduduk: nilai })}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition ${filter.statusPenduduk === nilai ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-600 hover:bg-teal-50"}`}>
              {label}
            </button>
          ))}
          <span className="self-center text-xs text-slate-400">Warga pindah/meninggal tidak dihapus — historinya tetap tersimpan, klik namanya untuk detail &amp; menandai status.</span>
        </div>
        {adaFilter && (
          <button className="mt-3 text-sm font-bold text-teal-700 hover:underline"
            onClick={() => { const f = { dusun: "", rw: "", rt: "", jenisKelamin: "", statusPenduduk: "", pekerjaan: "" }; setQ(""); setFilter(f); muat("", f); }}>
            ✕ Reset pencarian &amp; filter
          </button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <button className="btn" onClick={() => setTampilForm(!tampilForm)}>
          {tampilForm ? "Tutup Form" : "+ Tambah Penduduk (RT/RW/Kadus/Admin wilayahnya)"}
        </button>
        <a className="btn-ghost" href="/api/penduduk/import">⬇ Template CSV</a>
        <label className="btn-ghost cursor-pointer">
          {mengimpor ? "Mengimpor…" : "⬆ Import CSV"}
          <input type="file" accept=".csv,text/csv" className="hidden" onChange={imporCsv} disabled={mengimpor} />
        </label>
        <a className="btn-ghost" href="/api/penduduk/import?format=monografi">⬇ Template Monografi (.xlsx)</a>
        <label className="btn-ghost cursor-pointer">
          {mengimpor ? "Mengimpor…" : "⬆ Import Monografi (.xlsx/.csv)"}
          <input type="file" accept=".xlsx,.csv" className="hidden" onChange={imporMonografi} disabled={mengimpor} />
        </label>
        <a className="btn-ghost" href="/api/penduduk/export">⬇ Export CSV (wilayah saya)</a>
      </div>
      <p className="-mt-2 mb-4 text-xs text-slate-500">
        Import Monografi menerima file Excel format data penduduk desa: baris judul di atas, lalu kolom
        NO · NIK · KK · NAMA LENGKAP · TEMPAT TGL LAHIR (tempat, tanggal DD-MM-YYYY) · JK ·
        ALAMAT (KAMPUNG, RT, RW) · UMUR · SHDK · AGAMA · PENDIDIKAN · PEKERJAAN · AYAH · IBU.
        Dusun ditentukan dari nomor RW. NIK yang sudah terdaftar dilewati, tidak ditimpa.
        Status perkawinan tidak ada di format monografi, jadi terisi &quot;-&quot; dan bisa dilengkapi manual.
      </p>

      {hasilImport && (
        <div className="mb-4 rounded-2xl bg-teal-50 p-4 text-sm text-teal-950">
          <p><strong>{hasilImport.berhasil}</strong> dari {hasilImport.total} baris berhasil diimpor, <strong>{hasilImport.dilewati}</strong> dilewati
            {hasilImport.duplikatDb > 0 && <> ({hasilImport.duplikatDb} NIK sudah terdaftar di database, tidak ditimpa)</>}.</p>
          {hasilImport.gagalTotal > hasilImport.gagal?.length && (
            <p className="mt-1">Menampilkan {hasilImport.gagal.length} dari {hasilImport.gagalTotal} baris bermasalah pertama.</p>
          )}
          {hasilImport.gagal?.length > 0 && (
            <ul className="mt-2 max-h-48 list-disc overflow-y-auto pl-5">
              {hasilImport.gagal.map((g: any, i: number) => <li key={i}>Baris {g.baris} (NIK {g.nik}): {g.alasan}</li>)}
            </ul>
          )}
        </div>
      )}

      {tampilForm && (
        <form onSubmit={tambah} className="card mb-4">
          <h2 className="font-extrabold text-emerald-950">Tambah Penduduk Baru</h2>
          <p className="mt-1 text-xs text-slate-500">
            RT/RW/Kadus hanya bisa menambah penduduk di wilayahnya sendiri — sistem menolak bila di luar wilayah.
            Kolom NIK/No. KK wajib 16 digit.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {inputForm("nik", "NIK 16 digit", { required: true, inputMode: "numeric", maxLength: 16 })}
            {inputForm("noKk", "No. KK 16 digit", { required: true, inputMode: "numeric", maxLength: 16 })}
            {inputForm("namaLengkap", "Nama Lengkap", { required: true })}
            {inputForm("tempatLahir", "Tempat Lahir", { required: true })}
            {inputForm("tanggalLahir", "Tanggal Lahir", { required: true, type: "date" })}
            {selectForm("jenisKelamin", "Jenis Kelamin", ["Laki-laki", "Perempuan"])}
            {selectForm("agama", "Agama", ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Khonghucu", "Lainnya"])}
            {selectForm("pendidikan", "Pendidikan", ["Belum Sekolah", "SD", "SMP", "SMA", "SMK", "D3", "S1", "S2", "S3"])}
            {inputForm("pekerjaan", "Pekerjaan", { placeholder: "Petani / Pedagang / …" })}
            {selectForm("statusPerkawinan", "Status Perkawinan", ["Belum Kawin", "Kawin", "Cerai Hidup", "Cerai Mati"])}
            {selectForm("hubunganKeluarga", "Hubungan Keluarga", ["Kepala Keluarga", "Istri", "Suami", "Anak", "Orang Tua", "Famili Lain", "Lainnya"])}
            {inputForm("namaAyah", "Nama Ayah")}
            {inputForm("namaIbu", "Nama Ibu")}
            <div><label className="label">Dusun</label>
              <select className="input" value={form.dusun} onChange={(e) => { const d = e.target.value; setForm({ ...form, dusun: d, rw: Object.keys(WILAYAH[d])[0], rt: "001" }); }}>
                {DAFTAR_DUSUN.map((d) => <option key={d}>{d}</option>)}
              </select></div>
            <div><label className="label">RW</label>
              <select className="input" value={form.rw} onChange={(e) => setForm({ ...form, rw: e.target.value, rt: "001" })}>
                {Object.keys(WILAYAH[form.dusun]).map((r) => <option key={r} value={r}>RW {r}</option>)}
              </select></div>
            <div><label className="label">RT</label>
              <select className="input" value={form.rt} onChange={(e) => setForm({ ...form, rt: e.target.value })}>
                {Array.from({ length: WILAYAH[form.dusun][form.rw] }, (_, i) => String(i + 1).padStart(3, "0")).map((r) => <option key={r} value={r}>RT {r}</option>)}
              </select></div>
            <div className="sm:col-span-3">{inputForm("alamatLengkap", "Alamat Lengkap", { required: true })}</div>
          </div>
          <button className="btn mt-4">Simpan Penduduk</button>
        </form>
      )}

      {error && <ErrorBox pesan={error} />}
      {!data && !error && <Loading />}
      {data && (
        <>
          {/* Kartu di HP, tabel di desktop */}
          <div className="space-y-3 sm:hidden">
            {data.penduduk.map((p: any) => (
              <Link key={p.nik} href={`/admin/penduduk/${p.nik}`} className="card block !p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-extrabold text-emerald-950">{p.namaLengkap}</p>
                  <StatusBadge status={p.statusPenduduk} />
                </div>
                <p className="mt-1 font-mono text-xs text-slate-500">{p.nik}</p>
                <p className="text-sm text-slate-500">{p.dusun} RT {p.rt}/RW {p.rw} · {p.pekerjaan} · {p.jenisKelamin}</p>
                {p.statusPenduduk === "PINDAH" && <p className="mt-1 text-xs font-semibold text-amber-700">🚚 Pindah{p.tanggalStatus ? ` ${tanggal(p.tanggalStatus)}` : ""}{p.tujuanPindah ? ` → ${p.tujuanPindah}` : " (tujuan belum dicatat)"} · asal {p.dusun}, Kasomalang Kulon</p>}
                {p.statusPenduduk === "MENINGGAL" && <p className="mt-1 text-xs font-semibold text-slate-600">🕊️ Meninggal{p.tanggalStatus ? ` ${tanggal(p.tanggalStatus)}` : ""} · histori tetap tersimpan</p>}
              </Link>
            ))}
            {data.penduduk.length === 0 && <p className="card text-center text-sm text-slate-500">Tidak ada penduduk cocok dengan filter di wilayah akses Anda.</p>}
          </div>
          <div className="card hidden overflow-x-auto !p-0 sm:block">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
                <tr><th className="p-3">Nama</th><th className="p-3">NIK</th><th className="p-3">JK</th><th className="p-3">Wilayah</th><th className="p-3">Pekerjaan</th><th className="p-3">Pendidikan</th><th className="p-3">Status</th><th className="p-3"></th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.penduduk.map((p: any) => (
                  <tr key={p.nik} className="transition hover:bg-teal-50/50">
                    <td className="p-3 font-semibold">{p.namaLengkap}<span className="block text-xs font-normal text-slate-400">{p.hubunganKeluarga}</span>
                      {p.statusPenduduk === "PINDAH" && <span className="block text-xs font-semibold text-amber-700">🚚 Pindah{p.tanggalStatus ? ` ${tanggal(p.tanggalStatus)}` : ""}{p.tujuanPindah ? ` → ${p.tujuanPindah}` : ""}</span>}
                      {p.statusPenduduk === "MENINGGAL" && <span className="block text-xs font-semibold text-slate-500">🕊️ Meninggal{p.tanggalStatus ? ` ${tanggal(p.tanggalStatus)}` : ""}</span>}
                    </td>
                    <td className="p-3 font-mono text-xs">{p.nik}</td>
                    <td className="p-3">{p.jenisKelamin === "Laki-laki" ? "L" : "P"}</td>
                    <td className="p-3">{p.dusun}<span className="block text-xs text-slate-400">RT {p.rt}/RW {p.rw}</span></td>
                    <td className="p-3">{p.pekerjaan}</td>
                    <td className="p-3">{p.pendidikan}</td>
                    <td className="p-3"><StatusBadge status={p.statusPenduduk} /></td>
                    <td className="p-3"><Link href={`/admin/penduduk/${p.nik}`} className="font-bold whitespace-nowrap text-teal-700 hover:underline">360° →</Link></td>
                  </tr>
                ))}
                {data.penduduk.length === 0 && <tr><td colSpan={8} className="p-6 text-center text-slate-500">Tidak ada penduduk cocok dengan filter di wilayah akses Anda.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </ShellAdmin>
  );
}
