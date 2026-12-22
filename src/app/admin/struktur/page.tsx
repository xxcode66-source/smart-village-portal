"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ShellAdmin, Kartu, Loading, ErrorBox, PesanSukses, api, fotoKeDataUrl } from "@/components/ui";
import { DAFTAR_DUSUN } from "@/lib/wilayah";

/* eslint-disable @typescript-eslint/no-explicit-any */
const KATEGORI: [string, string][] = [
  ["KADES", "Kepala Desa"], ["SEKDES", "Sekretaris Desa"], ["KAUR_KASI", "Kaur / Kasi"],
  ["KADUS", "Kepala Dusun"], ["RW", "Ketua RW"], ["RT", "Ketua RT"], ["LAINNYA", "Lainnya"],
];
const KOSONG = { nama: "", jabatan: "", kategori: "KADUS", dusun: "", rw: "", rt: "", noWa: "", tampilWa: false, fotoUrl: "", urutan: "0", isAktif: true };

export default function AdminStrukturPage() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [form, setForm] = useState<any>(KOSONG);
  const [editId, setEditId] = useState<number | null>(null);
  const [tampilForm, setTampilForm] = useState(false);

  const muat = useCallback(async () => {
    try { setData(await api("/api/admin/perangkat")); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  async function aksi(fn: () => Promise<any>, sukses: string) {
    setPesan("");
    try { await fn(); setPesan(sukses); muat(); return true; }
    catch (err) { setPesan(err instanceof Error ? err.message : "Gagal."); return false; }
  }

  if (error) return <ShellAdmin judul="Struktur Organisasi"><ErrorBox pesan={error} /></ShellAdmin>;
  if (!data) return <ShellAdmin judul="Struktur Organisasi"><Loading /></ShellAdmin>;

  return (
    <ShellAdmin judul="Struktur Organisasi">
      <PesanSukses pesan={pesan} />
      <div className="mb-4 rounded-3xl bg-gradient-to-br from-emerald-900 to-teal-700 p-5 text-white">
        <p className="text-lg font-extrabold">🏛️ {data.daftar.filter((p: any) => p.isAktif).length} perangkat tampil di portal publik</p>
        <p className="mt-1 text-sm text-teal-50">
          Nama, jabatan, foto, dan wilayah tampil di halaman{" "}
          <Link href="/struktur-organisasi" className="font-bold underline">Struktur Organisasi</Link>.
          Nomor WA hanya tampil bila dicentang “tampilkan WA”.
        </p>
      </div>

      {data.bolehTulis && (
        <Kartu>
          {!tampilForm ? (
            <button className="btn w-full !py-3.5" onClick={() => { setForm(KOSONG); setEditId(null); setTampilForm(true); }}>
              ➕ Tambah Perangkat Desa
            </button>
          ) : (
            <form className="grid gap-3" onSubmit={async (e) => {
              e.preventDefault();
              const body = { ...form, urutan: Number(form.urutan) || 0 };
              const ok = await aksi(
                () => api("/api/admin/perangkat", {
                  method: editId ? "PATCH" : "POST",
                  body: JSON.stringify(editId ? { id: editId, ...body } : body),
                }),
                editId ? "Perangkat diperbarui di portal publik." : "Perangkat ditambahkan ke struktur organisasi.",
              );
              if (ok) { setTampilForm(false); setEditId(null); setForm(KOSONG); }
            }}>
              <h2 className="font-extrabold text-emerald-950">{editId ? "Edit Perangkat" : "Tambah Perangkat"}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className="label">Nama *</label>
                  <input className="input" required value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} /></div>
                <div><label className="label">Jabatan *</label>
                  <input className="input" required placeholder="mis. Kepala Dusun 1 / Ketua RT 003" value={form.jabatan}
                    onChange={(e) => setForm({ ...form, jabatan: e.target.value })} /></div>
                <div><label className="label">Kelompok</label>
                  <select className="input" value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value })}>
                    {KATEGORI.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select></div>
                <div><label className="label">Urutan Tampil</label>
                  <input className="input" type="number" value={form.urutan} onChange={(e) => setForm({ ...form, urutan: e.target.value })} /></div>
                <div><label className="label">Dusun</label>
                  <select className="input" value={form.dusun} onChange={(e) => setForm({ ...form, dusun: e.target.value })}>
                    <option value="">—</option>
                    {DAFTAR_DUSUN.map((d) => <option key={d}>{d}</option>)}
                  </select></div>
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="label">RW</label>
                    <input className="input" inputMode="numeric" placeholder="001" value={form.rw}
                      onChange={(e) => setForm({ ...form, rw: e.target.value.replace(/\D/g, "") })} /></div>
                  <div><label className="label">RT</label>
                    <input className="input" inputMode="numeric" placeholder="001" value={form.rt}
                      onChange={(e) => setForm({ ...form, rt: e.target.value.replace(/\D/g, "") })} /></div>
                </div>
                <div><label className="label">No. WA (opsional)</label>
                  <input className="input" inputMode="tel" placeholder="08…" value={form.noWa}
                    onChange={(e) => setForm({ ...form, noWa: e.target.value })} /></div>
                <label className="flex items-center gap-2.5 self-end pb-2 text-sm font-semibold text-slate-700">
                  <input type="checkbox" className="h-5 w-5 accent-teal-700" checked={form.tampilWa}
                    onChange={(e) => setForm({ ...form, tampilWa: e.target.checked })} />
                  Tampilkan tombol Chat WA di publik
                </label>
              </div>
              <label className="btn-ghost cursor-pointer">📷 Foto Perangkat (disarankan)
                <input type="file" accept="image/*" capture="environment" className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]; e.target.value = "";
                    if (file) {
                      try { const url = await fotoKeDataUrl(file, 800, 0.78); setForm((f: any) => ({ ...f, fotoUrl: url })); }
                      catch { setPesan("Foto gagal diproses."); }
                    }
                  }} />
              </label>
              {form.fotoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.fotoUrl} alt="Pratinjau foto perangkat" className="h-40 w-40 rounded-2xl border border-slate-200 object-cover" />
              )}
              <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-700">
                <input type="checkbox" className="h-5 w-5 accent-teal-700" checked={form.isAktif}
                  onChange={(e) => setForm({ ...form, isAktif: e.target.checked })} />
                Aktif / tampil di portal publik
              </label>
              <div className="flex gap-2">
                <button className="btn flex-1 !py-3">{editId ? "Simpan Perubahan" : "Tambah Perangkat"}</button>
                <button type="button" className="btn-ghost" onClick={() => { setTampilForm(false); setEditId(null); }}>Batal</button>
              </div>
            </form>
          )}
        </Kartu>
      )}

      <ul className="mt-4 space-y-3">
        {data.daftar.map((p: any) => (
          <li key={p.id} className={`card ${p.isAktif ? "" : "opacity-60"}`}>
            <div className="flex flex-wrap items-center gap-3">
              {p.fotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.fotoUrl} alt={p.nama} className="h-16 w-16 shrink-0 rounded-2xl object-cover" />
              ) : (
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-2xl font-extrabold text-white" aria-hidden>
                  {p.nama.trim().charAt(0).toUpperCase()}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-extrabold text-emerald-950">{p.nama}</p>
                <p className="text-sm font-semibold text-teal-700">{p.jabatan}</p>
                <p className="text-xs text-slate-500">
                  {KATEGORI.find(([v]) => v === p.kategori)?.[1] ?? p.kategori}
                  {p.dusun ? ` · ${p.dusun}` : ""}{p.rw ? ` RW ${p.rw}` : ""}{p.rt ? ` RT ${p.rt}` : ""}
                  {p.noWa ? ` · WA ${p.noWa}${p.tampilWa ? " (tampil publik)" : " (tidak tampil)"}` : ""}
                  {p.isAktif ? "" : " · NONAKTIF"}
                </p>
              </div>
              {data.bolehTulis && (
                <div className="flex shrink-0 gap-1.5">
                  <button className="btn-ghost !px-3 !py-2 text-xs" onClick={() => {
                    setForm({ ...p, dusun: p.dusun ?? "", rw: p.rw ?? "", rt: p.rt ?? "", noWa: p.noWa ?? "", fotoUrl: p.fotoUrl ?? "", urutan: String(p.urutan) });
                    setEditId(p.id); setTampilForm(true);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}>✏️ Edit</button>
                  <button className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700 ring-1 ring-red-100 transition active:scale-95"
                    onClick={() => {
                      if (!window.confirm(`Hapus ${p.nama} (${p.jabatan}) dari struktur organisasi?`)) return;
                      aksi(() => api(`/api/admin/perangkat?id=${p.id}`, { method: "DELETE" }), "Perangkat dihapus.");
                    }}>Hapus</button>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
      {data.daftar.length === 0 && (
        <Kartu><p className="py-6 text-center text-sm text-slate-500">Belum ada perangkat. Tambahkan kepala desa, sekdes, kadus, RW, dan RT di sini.</p></Kartu>
      )}
    </ShellAdmin>
  );
}
