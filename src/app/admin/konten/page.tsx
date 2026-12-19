"use client";
import { useEffect, useState } from "react";
import { ShellAdmin, Kartu, Loading, ErrorBox, StatusBadge, PesanSukses, GambarKonten, fotoKeDataUrl, api } from "@/components/ui";
import { rupiah, tanggal } from "@/lib/format";
import { WILAYAH, DAFTAR_DUSUN } from "@/lib/wilayah";

/* eslint-disable @typescript-eslint/no-explicit-any */
const TABS = [["produk", "🛍️ Marketplace"], ["berita", "📰 Berita"], ["galeri", "🖼️ Galeri"], ["profil", "🏡 Visi Misi & Profil"]] as const;

export default function KontenPage() {
  const [tab, setTab] = useState("produk");
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [beritaForm, setBeritaForm] = useState({ judul: "", kategori: "Umum", ringkasan: "", isi: "", gambarUrl: "" });
  const [galeriForm, setGaleriForm] = useState({ judul: "", kategori: "Kegiatan", deskripsi: "", gambarUrl: "" });
  const [produkForm, setProdukForm] = useState({ namaProduk: "", kategori: "Makanan & Minuman", harga: "", satuan: "pcs", stok: "", deskripsi: "", namaPenjual: "", noWa: "", dusun: "Dusun 1", rw: "001", rt: "001", gambarUrl: "" });
  const [profilForm, setProfilForm] = useState<any>(null);

  async function muat() {
    try {
      const d = await api<any>("/api/admin/konten");
      setData(d); setError("");
      setProfilForm(d.profil ?? { visi: "", misi: "", sambutanKades: "", namaKades: "", sejarah: "", alamatKantor: "", telepon: "", email: "", jamLayanan: "" });
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); }
  }
  useEffect(() => { muat(); }, []);

  async function kirim(fn: () => Promise<any>, sukses: string) {
    setPesan("");
    try { await fn(); setPesan(sukses); muat(); }
    catch (e) { setPesan(e instanceof Error ? e.message : "Gagal menyimpan."); }
  }

  async function pilihFoto(e: React.ChangeEvent<HTMLInputElement>, set: (v: string) => void) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try { set(await fotoKeDataUrl(file)); }
    catch { setPesan("Foto gagal diproses, coba foto lain."); }
  }

  if (error) return <ShellAdmin judul="Konten Publik"><ErrorBox pesan={error} /></ShellAdmin>;
  if (!data) return <ShellAdmin judul="Konten Publik"><Loading /></ShellAdmin>;
  const pending = data.produk.filter((p: any) => p.status === "PENDING").length;

  return (
    <ShellAdmin judul="Konten Publik — Berita, Galeri, Marketplace, Visi Misi">
      <PesanSukses pesan={pesan} />
      <div className="mb-5 flex gap-2 overflow-x-auto">
        {TABS.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${tab === id ? "bg-teal-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
            {label}{id === "produk" && pending > 0 ? ` (${pending} pending)` : ""}
          </button>
        ))}
      </div>

      {tab === "produk" && (
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Kartu>
              <h2 className="font-extrabold text-emerald-950">Tambah Produk (langsung tampil)</h2>
              <p className="mt-1 text-xs text-slate-500">Produk dari warga masuk sebagai PENDING dan harus disetujui dulu di daftar sebelah.</p>
              <form className="mt-3 grid gap-3" onSubmit={(e) => { e.preventDefault(); kirim(() => api("/api/admin/konten", { method: "POST", body: JSON.stringify({ tipe: "produk", ...produkForm, harga: Number(produkForm.harga) }) }), "Produk tampil di Marketplace Desa."); }}>
                <div><label className="label">Nama Produk</label><input className="input" required value={produkForm.namaProduk} onChange={(e) => setProdukForm({ ...produkForm, namaProduk: e.target.value })} /></div>
                <div className="grid grid-cols-3 gap-2">
                  <div><label className="label">Harga (Rp)</label><input className="input" type="number" min={1} required value={produkForm.harga} onChange={(e) => setProdukForm({ ...produkForm, harga: e.target.value })} /></div>
                  <div><label className="label">Satuan</label><input className="input" value={produkForm.satuan} onChange={(e) => setProdukForm({ ...produkForm, satuan: e.target.value })} /></div>
                  <div><label className="label">Stok</label><input className="input" type="number" min={0} value={produkForm.stok} onChange={(e) => setProdukForm({ ...produkForm, stok: e.target.value })} /></div>
                </div>
                <div><label className="label">Kategori</label>
                  <select className="input" value={produkForm.kategori} onChange={(e) => setProdukForm({ ...produkForm, kategori: e.target.value })}>
                    {["Makanan & Minuman", "Hasil Tani", "Kerajinan", "Jasa", "Lainnya"].map((k) => <option key={k}>{k}</option>)}
                  </select></div>
                <div><label className="label">Deskripsi</label><textarea className="input" rows={3} required value={produkForm.deskripsi} onChange={(e) => setProdukForm({ ...produkForm, deskripsi: e.target.value })} /></div>
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="label">Nama Penjual</label><input className="input" required value={produkForm.namaPenjual} onChange={(e) => setProdukForm({ ...produkForm, namaPenjual: e.target.value })} /></div>
                  <div><label className="label">No. WhatsApp</label><input className="input" required placeholder="08…" value={produkForm.noWa} onChange={(e) => setProdukForm({ ...produkForm, noWa: e.target.value })} /></div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div><label className="label">Dusun</label>
                    <select className="input" value={produkForm.dusun} onChange={(e) => { const d = e.target.value; const rw = Object.keys(WILAYAH[d])[0]; setProdukForm({ ...produkForm, dusun: d, rw, rt: "001" }); }}>
                      {DAFTAR_DUSUN.map((d) => <option key={d}>{d}</option>)}
                    </select></div>
                  <div><label className="label">RW</label>
                    <select className="input" value={produkForm.rw} onChange={(e) => setProdukForm({ ...produkForm, rw: e.target.value, rt: "001" })}>
                      {Object.keys(WILAYAH[produkForm.dusun]).map((r) => <option key={r} value={r}>{r}</option>)}
                    </select></div>
                  <div><label className="label">RT</label>
                    <select className="input" value={produkForm.rt} onChange={(e) => setProdukForm({ ...produkForm, rt: e.target.value })}>
                      {Array.from({ length: WILAYAH[produkForm.dusun][produkForm.rw] }, (_, i) => String(i + 1).padStart(3, "0")).map((r) => <option key={r} value={r}>{r}</option>)}
                    </select></div>
                </div>
                <label className="btn-ghost cursor-pointer">📷 Foto Produk (opsional)
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => pilihFoto(e, (v) => setProdukForm((f) => ({ ...f, gambarUrl: v })))} />
                </label>
                {produkForm.gambarUrl && <GambarKonten src={produkForm.gambarUrl} judul="Pratinjau" tinggi="h-32" />}
                <button className="btn">Tampilkan di Marketplace</button>
              </form>
            </Kartu>
          </div>
          <div className="space-y-3 lg:col-span-3">
            {data.produk.map((p: any) => (
              <Kartu key={p.id}>
                <div className="flex gap-4">
                  <div className="w-28 shrink-0"><GambarKonten src={p.gambarUrl} judul={p.namaProduk} kategori={p.kategori} tinggi="h-24" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-extrabold text-emerald-950">{p.namaProduk}</h3>
                      <StatusBadge status={p.status} />
                    </div>
                    <p className="text-sm font-bold text-amber-700">{rupiah(p.harga)} /{p.satuan}{p.stok != null ? ` · stok ${p.stok}` : ""}</p>
                    <p className="mt-0.5 line-clamp-2 text-sm text-slate-500">{p.deskripsi}</p>
                    <p className="mt-1 text-xs text-slate-400">{p.namaPenjual}{p.nikPenjual ? ` (${p.nikPenjual})` : ""} · {p.dusun} RT {p.rt}/RW {p.rw} · WA {p.noWa}</p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {p.status !== "DISETUJUI" && <button className="btn !px-3 !py-1.5 text-xs" onClick={() => kirim(() => api("/api/admin/konten", { method: "PATCH", body: JSON.stringify({ tipe: "produk-status", id: p.id, status: "DISETUJUI" }) }), `Produk "${p.namaProduk}" tampil di marketplace.`)}>✅ Setujui & Tampilkan</button>}
                      {p.status !== "DITOLAK" && <button className="btn-merah !px-3 !py-1.5 text-xs" onClick={() => kirim(() => api("/api/admin/konten", { method: "PATCH", body: JSON.stringify({ tipe: "produk-status", id: p.id, status: "DITOLAK", catatan: "Ditolak admin desa" }) }), "Produk ditolak / disembunyikan.")}>Tolak / Sembunyikan</button>}
                      <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => { if (confirm(`Hapus produk "${p.namaProduk}"?`)) kirim(() => api(`/api/admin/konten?tipe=produk&id=${p.id}`, { method: "DELETE" }), "Produk dihapus."); }}>Hapus</button>
                    </div>
                  </div>
                </div>
              </Kartu>
            ))}
            {data.produk.length === 0 && <Kartu><p className="text-sm text-slate-500">Belum ada produk.</p></Kartu>}
          </div>
        </div>
      )}

      {tab === "berita" && (
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Kartu>
              <h2 className="font-extrabold text-emerald-950">Tulis Berita / Pengumuman</h2>
              <form className="mt-3 grid gap-3" onSubmit={(e) => { e.preventDefault(); kirim(() => api("/api/admin/konten", { method: "POST", body: JSON.stringify({ tipe: "berita", ...beritaForm }) }), "Berita terbit di portal publik."); setBeritaForm({ judul: "", kategori: "Umum", ringkasan: "", isi: "", gambarUrl: "" }); }}>
                <div><label className="label">Judul</label><input className="input" required value={beritaForm.judul} onChange={(e) => setBeritaForm({ ...beritaForm, judul: e.target.value })} /></div>
                <div><label className="label">Kategori</label>
                  <select className="input" value={beritaForm.kategori} onChange={(e) => setBeritaForm({ ...beritaForm, kategori: e.target.value })}>
                    {["Umum", "Pemerintahan", "Ekonomi", "Pelayanan", "Kegiatan", "Kesehatan", "Pembangunan"].map((k) => <option key={k}>{k}</option>)}
                  </select></div>
                <div><label className="label">Ringkasan (tampil di kartu)</label><textarea className="input" rows={2} value={beritaForm.ringkasan} onChange={(e) => setBeritaForm({ ...beritaForm, ringkasan: e.target.value })} placeholder="Kosongkan = diambil dari awal isi" /></div>
                <div><label className="label">Isi Berita</label><textarea className="input" rows={8} required value={beritaForm.isi} onChange={(e) => setBeritaForm({ ...beritaForm, isi: e.target.value })} /></div>
                <label className="btn-ghost cursor-pointer">📷 Foto Berita (opsional)
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => pilihFoto(e, (v) => setBeritaForm((f) => ({ ...f, gambarUrl: v })))} />
                </label>
                {beritaForm.gambarUrl && <GambarKonten src={beritaForm.gambarUrl} judul="Pratinjau" tinggi="h-32" />}
                <button className="btn">Terbitkan Berita</button>
              </form>
            </Kartu>
          </div>
          <div className="space-y-3 lg:col-span-3">
            {data.berita.map((b: any) => (
              <Kartu key={b.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge bg-amber-100 text-amber-800">{b.kategori}</span>
                  {!b.isPublik && <span className="badge bg-slate-200 text-slate-600">DISEMBUNYIKAN</span>}
                  <span className="text-xs text-slate-400">{tanggal(b.createdAt)} · {b.penulis}</span>
                </div>
                <h3 className="mt-1.5 font-extrabold text-emerald-950">{b.judul}</h3>
                <p className="mt-0.5 line-clamp-2 text-sm text-slate-500">{b.ringkasan}</p>
                <div className="mt-2.5 flex gap-2">
                  <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => kirim(() => api("/api/admin/konten", { method: "PATCH", body: JSON.stringify({ tipe: "berita-publik", id: b.id, isPublik: !b.isPublik }) }), b.isPublik ? "Berita disembunyikan." : "Berita ditampilkan lagi.")}>{b.isPublik ? "Sembunyikan" : "Tampilkan"}</button>
                  <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => { if (confirm(`Hapus berita "${b.judul}"?`)) kirim(() => api(`/api/admin/konten?tipe=berita&id=${b.id}`, { method: "DELETE" }), "Berita dihapus."); }}>Hapus</button>
                </div>
              </Kartu>
            ))}
          </div>
        </div>
      )}

      {tab === "galeri" && (
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Kartu>
              <h2 className="font-extrabold text-emerald-950">Tambah Foto Galeri</h2>
              <form className="mt-3 grid gap-3" onSubmit={(e) => { e.preventDefault(); kirim(() => api("/api/admin/konten", { method: "POST", body: JSON.stringify({ tipe: "galeri", ...galeriForm }) }), "Foto masuk galeri portal."); setGaleriForm({ judul: "", kategori: "Kegiatan", deskripsi: "", gambarUrl: "" }); }}>
                <div><label className="label">Judul Foto</label><input className="input" required value={galeriForm.judul} onChange={(e) => setGaleriForm({ ...galeriForm, judul: e.target.value })} /></div>
                <div><label className="label">Kategori</label>
                  <select className="input" value={galeriForm.kategori} onChange={(e) => setGaleriForm({ ...galeriForm, kategori: e.target.value })}>
                    {["Kegiatan", "Fasilitas", "Pemerintahan", "Kesehatan", "Ekonomi", "Alam"].map((k) => <option key={k}>{k}</option>)}
                  </select></div>
                <div><label className="label">Deskripsi</label><textarea className="input" rows={2} value={galeriForm.deskripsi} onChange={(e) => setGaleriForm({ ...galeriForm, deskripsi: e.target.value })} /></div>
                <label className="btn-ghost cursor-pointer">📷 Pilih Foto dari HP/Komputer
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => pilihFoto(e, (v) => setGaleriForm((f) => ({ ...f, gambarUrl: v })))} />
                </label>
                {galeriForm.gambarUrl && <GambarKonten src={galeriForm.gambarUrl} judul="Pratinjau" tinggi="h-36" />}
                <button className="btn">Tambahkan ke Galeri</button>
              </form>
            </Kartu>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:col-span-3">
            {data.galeri.map((g: any) => (
              <div key={g.id} className="card !p-3">
                <GambarKonten src={g.gambarUrl} judul={g.judul} kategori={g.kategori} tinggi="h-32" />
                <p className="mt-2 font-bold text-emerald-950">{g.judul}</p>
                <p className="text-xs text-slate-400">{g.kategori}{!g.isPublik ? " · disembunyikan" : ""}</p>
                <div className="mt-2 flex gap-2">
                  <button className="btn-ghost !px-2.5 !py-1 text-xs" onClick={() => kirim(() => api("/api/admin/konten", { method: "PATCH", body: JSON.stringify({ tipe: "galeri-publik", id: g.id, isPublik: !g.isPublik }) }), "Galeri diperbarui.")}>{g.isPublik ? "Sembunyikan" : "Tampilkan"}</button>
                  <button className="btn-ghost !px-2.5 !py-1 text-xs" onClick={() => { if (confirm(`Hapus "${g.judul}"?`)) kirim(() => api(`/api/admin/konten?tipe=galeri&id=${g.id}`, { method: "DELETE" }), "Foto galeri dihapus."); }}>Hapus</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "profil" && profilForm && (
        <Kartu>
          <h2 className="font-extrabold text-emerald-950">Visi, Misi & Profil Desa</h2>
          <p className="mt-1 text-xs text-slate-500">Tampil di halaman utama portal publik. Ganti teks contoh dengan visi/misi resmi desa di sini.</p>
          <form className="mt-4 grid gap-4" onSubmit={(e) => { e.preventDefault(); kirim(() => api("/api/admin/konten", { method: "PATCH", body: JSON.stringify({ tipe: "profil", ...profilForm }) }), "Profil desa tersimpan dan tampil di portal publik."); }}>
            <div><label className="label">Visi Desa</label><textarea className="input" rows={3} required value={profilForm.visi ?? ""} onChange={(e) => setProfilForm({ ...profilForm, visi: e.target.value })} /></div>
            <div><label className="label">Misi Desa (satu baris per poin)</label><textarea className="input" rows={6} required value={profilForm.misi ?? ""} onChange={(e) => setProfilForm({ ...profilForm, misi: e.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Nama Kepala Desa</label><input className="input" value={profilForm.namaKades ?? ""} onChange={(e) => setProfilForm({ ...profilForm, namaKades: e.target.value })} /></div>
              <div><label className="label">Jam Layanan</label><input className="input" value={profilForm.jamLayanan ?? ""} onChange={(e) => setProfilForm({ ...profilForm, jamLayanan: e.target.value })} placeholder="Senin–Jumat 08.00–15.00 WIB" /></div>
            </div>
            <div><label className="label">Sambutan Kepala Desa</label><textarea className="input" rows={4} value={profilForm.sambutanKades ?? ""} onChange={(e) => setProfilForm({ ...profilForm, sambutanKades: e.target.value })} /></div>
            <div><label className="label">Sejarah / Tentang Desa</label><textarea className="input" rows={3} value={profilForm.sejarah ?? ""} onChange={(e) => setProfilForm({ ...profilForm, sejarah: e.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div><label className="label">Alamat Kantor</label><input className="input" value={profilForm.alamatKantor ?? ""} onChange={(e) => setProfilForm({ ...profilForm, alamatKantor: e.target.value })} /></div>
              <div><label className="label">Telepon / WA Kantor</label><input className="input" value={profilForm.telepon ?? ""} onChange={(e) => setProfilForm({ ...profilForm, telepon: e.target.value })} /></div>
              <div><label className="label">Email Desa</label><input className="input" value={profilForm.email ?? ""} onChange={(e) => setProfilForm({ ...profilForm, email: e.target.value })} /></div>
            </div>
            <button className="btn justify-self-start">Simpan Profil Desa</button>
          </form>
        </Kartu>
      )}
    </ShellAdmin>
  );
}
