"use client";
import { useCallback, useEffect, useState } from "react";
import { ShellAdmin, Kartu, Loading, ErrorBox, PesanSukses, api } from "@/components/ui";
import { rupiah, tanggal } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
const JENIS = ["PBI_KIS", "PKH", "BPNT", "BLT_DD", "RUTILAHU", "LAINNYA"];
const labelJenis = (j: string) => j.replaceAll("_", "-");

export default function AdminBansosPage() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [q, setQ] = useState("");
  const [jenisFilter, setJenisFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("SEMUA");
  const [form, setForm] = useState({ nik: "", jenisBantuan: "PKH", nomorKartu: "", tahunMulai: String(new Date().getFullYear()), keterangan: "" });
  const [tampilForm, setTampilForm] = useState(false);
  const [penyaluran, setPenyaluran] = useState<Record<number, any>>({});
  const [edit, setEdit] = useState<any>(null);

  const muat = useCallback(async () => {
    try {
      const params = new URLSearchParams({ q, jenis: jenisFilter, status: statusFilter });
      setData(await api(`/api/admin/bansos?${params}`));
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); }
  }, [q, jenisFilter, statusFilter]);
  useEffect(() => { const t = setTimeout(muat, 250); return () => clearTimeout(t); }, [muat]);

  async function aksi(fn: () => Promise<any>, sukses: string) {
    setPesan("");
    try { await fn(); setPesan(sukses); muat(); }
    catch (err) { setPesan(err instanceof Error ? err.message : "Gagal."); }
  }

  if (error) return <ShellAdmin judul="Bansos"><ErrorBox pesan={error} /></ShellAdmin>;
  if (!data) return <ShellAdmin judul="Bansos"><Loading /></ShellAdmin>;
  const aktif = data.daftar.filter((b: any) => b.statusAktif).length;

  return (
    <ShellAdmin judul="Bantuan Sosial (Bansos)">
      <PesanSukses pesan={pesan} />
      <div className="mb-4 rounded-3xl bg-gradient-to-br from-emerald-900 to-teal-700 p-5 text-white">
        <p className="text-lg font-extrabold">🤝 {aktif} penerima aktif{data.daftar.length !== aktif ? ` · ${data.daftar.length - aktif} nonaktif` : ""}</p>
        <p className="mt-1 text-sm text-teal-50">
          {data.bolehTulis
            ? "Tambah/ubah/nonaktifkan penerima dan catat setiap penyaluran — warga melihat riwayatnya di Portal Warga."
            : "Anda melihat penerima di wilayah Anda. Mengubah data bansos oleh Kadus/admin desa."}
        </p>
      </div>

      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <input className="input" placeholder="Cari nama atau NIK penerima…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input sm:!w-44" value={jenisFilter} onChange={(e) => setJenisFilter(e.target.value)}>
          <option value="">Semua Jenis</option>
          {JENIS.map((j) => <option key={j} value={j}>{labelJenis(j)}</option>)}
        </select>
        <select className="input sm:!w-40" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="SEMUA">Aktif + Nonaktif</option>
          <option value="AKTIF">Aktif Saja</option>
          <option value="NONAKTIF">Nonaktif Saja</option>
        </select>
      </div>

      {data.bolehTulis && (
        <Kartu>
          {!tampilForm ? (
            <button className="btn w-full !py-3.5" onClick={() => setTampilForm(true)}>➕ Tambah Penerima Bansos</button>
          ) : (
            <form className="grid gap-3" onSubmit={async (e) => {
              e.preventDefault();
              await aksi(
                () => api("/api/admin/bansos", { method: "POST", body: JSON.stringify({ ...form, tahunMulai: Number(form.tahunMulai) }) }),
                "Penerima bansos ditambahkan dan tampil di Portal Warga penerima.",
              );
              setForm({ nik: "", jenisBantuan: "PKH", nomorKartu: "", tahunMulai: String(new Date().getFullYear()), keterangan: "" });
              setTampilForm(false);
            }}>
              <h2 className="font-extrabold text-emerald-950">Tambah Penerima</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className="label">NIK Penerima *</label>
                  <input className="input" required inputMode="numeric" maxLength={16} value={form.nik}
                    onChange={(e) => setForm({ ...form, nik: e.target.value.replace(/\D/g, "") })} /></div>
                <div><label className="label">Jenis Bantuan *</label>
                  <select className="input" value={form.jenisBantuan} onChange={(e) => setForm({ ...form, jenisBantuan: e.target.value })}>
                    {JENIS.map((j) => <option key={j} value={j}>{labelJenis(j)}</option>)}
                  </select></div>
                <div><label className="label">Nomor Kartu</label>
                  <input className="input" value={form.nomorKartu} onChange={(e) => setForm({ ...form, nomorKartu: e.target.value })} /></div>
                <div><label className="label">Tahun Mulai *</label>
                  <input className="input" required type="number" value={form.tahunMulai}
                    onChange={(e) => setForm({ ...form, tahunMulai: e.target.value })} /></div>
              </div>
              <div><label className="label">Keterangan</label>
                <input className="input" value={form.keterangan} onChange={(e) => setForm({ ...form, keterangan: e.target.value })} /></div>
              <div className="flex gap-2">
                <button className="btn flex-1 !py-3">Simpan Penerima</button>
                <button type="button" className="btn-ghost" onClick={() => setTampilForm(false)}>Batal</button>
              </div>
            </form>
          )}
        </Kartu>
      )}

      <ul className="mt-4 space-y-3">
        {data.daftar.map((b: any) => {
          const pf = penyaluran[b.id] ?? { tanggal: new Date().toISOString().slice(0, 10), bentuk: "Tunai", nominal: "", keterangan: "" };
          return (
            <li key={b.id} className={`card ${b.statusAktif ? "" : "opacity-70"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-extrabold text-emerald-950">{b.penduduk.namaLengkap}</p>
                  <p className="mt-1 flex flex-wrap gap-1.5">
                    <span className="badge bg-teal-100 text-teal-800">{labelJenis(b.jenisBantuan)}</span>
                    <span className={`badge ${b.statusAktif ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`}>
                      {b.statusAktif ? "AKTIF" : "NONAKTIF"}
                    </span>
                    <span className="badge bg-sky-100 text-sky-800">📍 {b.penduduk.dusun} RT {b.penduduk.rt}/RW {b.penduduk.rw}</span>
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    NIK <span className="font-mono">{b.nik}</span> · Kartu {b.nomorKartu ?? "-"} · sejak {b.tahunMulai}
                    {b.keterangan ? ` · ${b.keterangan}` : ""}
                  </p>
                </div>
                {data.bolehTulis && (
                  <div className="flex shrink-0 gap-1.5">
                    <button className="btn-ghost !px-3 !py-2 text-xs" onClick={() => setEdit(edit?.id === b.id ? null : { ...b })}>
                      ✏️ Edit
                    </button>
                    <button className={`rounded-xl px-3 py-2 text-xs font-bold transition active:scale-95 ${b.statusAktif ? "bg-red-50 text-red-700 ring-1 ring-red-100" : "bg-teal-50 text-teal-800 ring-1 ring-teal-100"}`}
                      onClick={() => aksi(
                        () => api("/api/admin/bansos", { method: "PATCH", body: JSON.stringify({ id: b.id, statusAktif: !b.statusAktif }) }),
                        b.statusAktif ? "Penerima dinonaktifkan (riwayat tetap tersimpan)." : "Penerima diaktifkan kembali.",
                      )}>
                      {b.statusAktif ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </div>
                )}
              </div>

              {edit?.id === b.id && (
                <form className="mt-3 grid gap-2 rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-100 sm:grid-cols-3" onSubmit={async (e) => {
                  e.preventDefault();
                  await aksi(
                    () => api("/api/admin/bansos", {
                      method: "PATCH",
                      body: JSON.stringify({ id: b.id, jenisBantuan: edit.jenisBantuan, nomorKartu: edit.nomorKartu, tahunMulai: Number(edit.tahunMulai), keterangan: edit.keterangan }),
                    }),
                    "Data bansos diperbarui.",
                  );
                  setEdit(null);
                }}>
                  <select className="input" value={edit.jenisBantuan} onChange={(e) => setEdit({ ...edit, jenisBantuan: e.target.value })}>
                    {JENIS.map((j) => <option key={j} value={j}>{labelJenis(j)}</option>)}
                  </select>
                  <input className="input" placeholder="Nomor kartu" value={edit.nomorKartu ?? ""} onChange={(e) => setEdit({ ...edit, nomorKartu: e.target.value })} />
                  <input className="input" type="number" placeholder="Tahun mulai" value={edit.tahunMulai} onChange={(e) => setEdit({ ...edit, tahunMulai: e.target.value })} />
                  <input className="input sm:col-span-2" placeholder="Keterangan" value={edit.keterangan ?? ""} onChange={(e) => setEdit({ ...edit, keterangan: e.target.value })} />
                  <button className="btn !py-2.5">Simpan</button>
                </form>
              )}

              <div className="mt-3 border-t border-slate-100 pt-3">
                <p className="text-sm font-extrabold text-emerald-950">Riwayat Penyaluran ({b.penyaluran.length})</p>
                {b.penyaluran.length === 0 ? (
                  <p className="mt-1 text-sm text-slate-500">Belum ada penyaluran tercatat.</p>
                ) : (
                  <ul className="mt-1.5 divide-y divide-slate-100 text-sm">
                    {b.penyaluran.map((s: any) => (
                      <li key={s.id} className="flex flex-wrap justify-between gap-2 py-2">
                        <span>{tanggal(s.tanggal)} · {s.bentuk}{s.keterangan ? ` · ${s.keterangan}` : ""}
                          <span className="block text-xs text-slate-400">dicatat {s.dicatatOleh}</span>
                        </span>
                        {s.nominal != null && <strong className="text-teal-800">{rupiah(s.nominal)}</strong>}
                      </li>
                    ))}
                  </ul>
                )}
                {data.bolehTulis && b.statusAktif && (
                  <form className="mt-3 grid gap-2 sm:grid-cols-[auto_1fr_1fr_auto]" onSubmit={async (e) => {
                    e.preventDefault();
                    await aksi(
                      () => api("/api/admin/bansos", {
                        method: "PATCH",
                        body: JSON.stringify({ id: b.id, aksi: "CATAT_PENYALURAN", ...pf, nominal: pf.nominal === "" ? null : Number(pf.nominal) }),
                      }),
                      "Penyaluran tercatat dan terlihat warga di Portal Warga.",
                    );
                    setPenyaluran({ ...penyaluran, [b.id]: { ...pf, nominal: "", keterangan: "" } });
                  }}>
                    <input className="input sm:!w-44" type="date" required value={pf.tanggal}
                      onChange={(e) => setPenyaluran({ ...penyaluran, [b.id]: { ...pf, tanggal: e.target.value } })} />
                    <input className="input" required placeholder="Bentuk (Tunai/Sembako/Transfer)" value={pf.bentuk}
                      onChange={(e) => setPenyaluran({ ...penyaluran, [b.id]: { ...pf, bentuk: e.target.value } })} />
                    <input className="input" type="number" min={0} placeholder="Nominal Rp (opsional)" value={pf.nominal}
                      onChange={(e) => setPenyaluran({ ...penyaluran, [b.id]: { ...pf, nominal: e.target.value } })} />
                    <button className="btn !py-2.5">➕ Catat</button>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {data.daftar.length === 0 && (
        <Kartu><p className="py-6 text-center text-sm text-slate-500">Tidak ada penerima bansos pada filter ini.</p></Kartu>
      )}
    </ShellAdmin>
  );
}
