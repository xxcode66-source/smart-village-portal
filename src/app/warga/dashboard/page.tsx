"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ShellWarga, Kartu, Loading, ErrorBox, StatusBadge, PesanSukses, GambarKonten, fotoKeDataUrl, api } from "@/components/ui";
import { rupiah, tanggal, tanggalWaktu } from "@/lib/format";
import { TEMPLATE_SURAT, templateById } from "@/lib/template-surat";
import { KartuPbb } from "@/components/kartu-pbb";
import { PanelOjek } from "@/components/ojek";
import { QrVerifikasi } from "@/components/qr";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function DashboardWarga() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("beranda");
  const [pesan, setPesan] = useState("");
  // v8: form surat warga = form template yang sama seperti admin.
  const [templateId, setTemplateId] = useState("domisili");
  const [nilaiSurat, setNilaiSurat] = useState<Record<string, string>>({});
  const [fotoKtp, setFotoKtp] = useState("");
  const [fotoKk, setFotoKk] = useState("");
  const [ubahForm, setUbahForm] = useState({ field: "pekerjaan", nilai: "", alasan: "" });
  const [produkForm, setProdukForm] = useState({ namaProduk: "", kategori: "Makanan & Minuman", harga: "", satuan: "pcs", stok: "", deskripsi: "", noWa: "", gambarUrl: "" });
  const [laporanForm, setLaporanForm] = useState({ kategori: "Infrastruktur", judul: "", isi: "", lokasi: "", fotoGambar: "" });
  const [buktiForm, setBuktiForm] = useState<any>(null);
  // v9: perbaiki surat yang diminta perbaikan admin, lalu kirim ulang.
  const [perbaiki, setPerbaiki] = useState<any>(null); // {id, nilai, fotoKtp, fotoKk}

  async function muat() {
    try { setData(await api("/api/warga/saya")); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); }
  }
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t) setTab(t);
    muat();
  }, []);

  function gantiTab(t: string) {
    setTab(t);
    window.history.replaceState(null, "", `/warga/dashboard?tab=${t}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function kirim(fn: () => Promise<any>, sukses: string) {
    setPesan("");
    try { await fn(); setPesan(sukses); muat(); }
    catch (err) { setPesan(err instanceof Error ? err.message : "Gagal mengirim."); }
  }

  if (error) return <ShellWarga judul="Dashboard Warga"><ErrorBox pesan={error} /></ShellWarga>;
  if (!data) return <ShellWarga judul="Dashboard Warga"><Loading /></ShellWarga>;
  const p = data.penduduk;
  const totalTunggakan = data.kepemilikan.reduce((a: number, k: any) => a + k.sppt.tagihan.filter((t: any) => t.statusBayar === "BELUM_BAYAR").reduce((x: number, t: any) => x + t.nominalPajak, 0), 0);
  const suratBerjalan = data.surat.filter((s: any) => !["SELESAI", "DITOLAK"].includes(s.statusPengajuan)).length;
  const suratPerluPerbaikan = data.surat.filter((s: any) => s.statusPengajuan === "PERLU_PERBAIKAN").length;
  const templateWarga = TEMPLATE_SURAT.filter((t) => t.untukWarga);
  const tplSurat = templateWarga.find((t) => t.id === templateId) ?? templateWarga[0];
  // Biodata dari akun warga sendiri jadi nilai awal field template.
  const biodataAwal: Record<string, string> = {
    nama: p.namaLengkap, nik: p.nik, tempatLahir: p.tempatLahir,
    tanggalLahir: String(p.tanggalLahir ?? "").slice(0, 10),
    jenisKelamin: p.jenisKelamin, agama: p.agama, pekerjaan: p.pekerjaan,
    alamat: `${p.alamatLengkap}, ${p.dusun} RT ${p.rt}/RW ${p.rw}, Desa Kasomalang Kulon, Kecamatan Kasomalang, Kabupaten Subang`,
  };
  const nilaiField = (kunci: string) => nilaiSurat[kunci] ?? biodataAwal[kunci] ?? "";
  const setoranMenunggu = (data.setoran ?? []).filter((s: any) => s.status.startsWith("MENUNGGU")).length;

  return (
    <ShellWarga judul={`Halo, ${p.namaLengkap} 👋`} tab={tab} onTab={gantiTab}>
      <PesanSukses pesan={pesan} />
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>

          {tab === "beranda" && (
            <div className="space-y-4">
              <div className="rounded-3xl bg-gradient-to-br from-emerald-900 to-teal-700 p-5 text-white">
                <p className="text-sm text-teal-100">{p.dusun} RT {p.rt}/RW {p.rw} · NIK {p.nik}</p>
                <p className="mt-2 text-lg font-bold">
                  {totalTunggakan > 0 ? <>Tunggakan PBB Anda <span className="text-amber-300">{rupiah(totalTunggakan)}</span></> : "PBB Anda lunas semua. 🎉"}
                </p>
                <p className="mt-1 text-sm text-teal-50">
                  Bayar lewat ketua RT setempat, lalu upload foto buktinya di menu PBB — RT &amp; desa yang memverifikasi.
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4">
                  <button onClick={() => gantiTab("pbb")} className="rounded-2xl bg-white/15 px-2 py-3 font-semibold transition active:scale-95">🧾<span className="mt-1 block">PBB Saya{setoranMenunggu ? ` (${setoranMenunggu} menunggu)` : ""}</span></button>
                  <button onClick={() => gantiTab("surat")} className="rounded-2xl bg-white/15 px-2 py-3 font-semibold transition active:scale-95">✉️<span className="mt-1 block">Ajukan Surat{suratPerluPerbaikan ? ` (⚠️ ${suratPerluPerbaikan} perlu perbaikan)` : suratBerjalan ? ` (${suratBerjalan} berjalan)` : ""}</span></button>
                  <button onClick={() => gantiTab("ojek")} className="rounded-2xl bg-white/15 px-2 py-3 font-semibold transition active:scale-95">🛵<span className="mt-1 block">Ojek & Antar Desa</span></button>
                  <button onClick={() => gantiTab("toko")} className="rounded-2xl bg-white/15 px-2 py-3 font-semibold transition active:scale-95">🛍️<span className="mt-1 block">Jual Produk</span></button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Kartu><p className="text-2xl" aria-hidden>🤝</p><p className="mt-1 text-2xl font-extrabold text-teal-800">{data.bansos.filter((b: any) => b.statusAktif).length}</p><p className="text-sm text-slate-500">Bantuan sosial aktif</p>
                  <button className="mt-1 text-sm font-bold text-teal-700" onClick={() => gantiTab("akun")}>Lihat detail →</button></Kartu>
                <Kartu delay={0.05}><p className="text-2xl" aria-hidden>👨‍👩‍👧</p><p className="mt-1 text-2xl font-extrabold text-teal-800">{data.anggotaKk.length}</p><p className="text-sm text-slate-500">Anggota keluarga (1 KK)</p>
                  <button className="mt-1 text-sm font-bold text-teal-700" onClick={() => gantiTab("akun")}>Lihat KK →</button></Kartu>
              </div>

              {(data.jadwal ?? []).length > 0 && (
                <Kartu>
                  <h2 className="mb-3 font-extrabold text-emerald-950">🗓️ Agenda Desa Terdekat</h2>
                  <ul className="divide-y divide-slate-100 text-sm">
                    {data.jadwal.map((j: any) => (
                      <li key={j.id} className="py-2.5">
                        <strong>{j.judulKegiatan}</strong>
                        <span className="block text-slate-500">{tanggalWaktu(j.tanggalMulai)} · {j.lokasi}</span>
                      </li>
                    ))}
                  </ul>
                </Kartu>
              )}

              {(data.berita ?? []).length > 0 && (
                <Kartu>
                  <h2 className="mb-3 font-extrabold text-emerald-950">📰 Berita Desa Terbaru</h2>
                  <ul className="divide-y divide-slate-100 text-sm">
                    {data.berita.map((b: any) => (
                      <li key={b.id} className="py-2.5">
                        <Link href={`/berita/${b.id}`} className="font-semibold text-teal-800 hover:underline">{b.judul}</Link>
                        <span className="block text-xs text-slate-400">{b.kategori} · {tanggal(b.createdAt)}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href="/marketplace" className="mt-3 inline-block text-sm font-bold text-teal-700 hover:underline">🛍️ Lihat Marketplace Desa →</Link>
                </Kartu>
              )}
            </div>
          )}

          {tab === "pbb" && (
            <div className="space-y-4">
              <Kartu>
                <p className="text-sm">Total tunggakan PBB Anda: <strong className={totalTunggakan ? "text-red-600" : "text-emerald-700"}>{rupiah(totalTunggakan)}</strong></p>
                <p className="mt-1 text-sm text-slate-500">
                  Cara bayar: bayar tunai ke <strong>ketua RT</strong> → foto bukti/kwitansinya → upload di tombol
                  <strong> “Upload Bukti”</strong> pada tahun yang dibayar → RT menyetujui → RT setor ke desa →
                  desa approve → status jadi <strong>LUNAS</strong>.
                </p>
              </Kartu>

              {buktiForm && (
                <form className="card border-2 !border-teal-600" onSubmit={(e) => {
                  e.preventDefault();
                  kirim(() => api("/api/pbb/setoran", { method: "POST", body: JSON.stringify({ nop: buktiForm.nop, tahun: buktiForm.tahun, buktiGambar: buktiForm.bukti, keterangan: buktiForm.keterangan }) }),
                    "Bukti terkirim. Menunggu RT menyetujui, lalu desa memverifikasi setelah RT menyetor uangnya.");
                  setBuktiForm(null);
                }}>
                  <h2 className="font-extrabold text-emerald-950">Upload Bukti Bayar PBB {buktiForm.tahun}</h2>
                  <p className="mt-1 text-sm text-slate-500">NOP {buktiForm.nop} · {rupiah(buktiForm.nominal)} · atas nama {p.namaLengkap} (NIK {p.nik})</p>
                  <label className="btn-ghost mt-3 w-full cursor-pointer">📷 {buktiForm.bukti ? "Ganti Foto Bukti" : "Ambil / Pilih Foto Bukti dari RT"}
                    <input type="file" accept="image/*" capture="environment" className="hidden" required={!buktiForm.bukti}
                      onChange={async (e) => {
                        const file = e.target.files?.[0]; e.target.value = "";
                        if (file) { try { const url = await fotoKeDataUrl(file); setBuktiForm((f: any) => ({ ...f, bukti: url })); } catch { setPesan("Foto gagal diproses."); } }
                      }} />
                  </label>
                  {buktiForm.bukti && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={buktiForm.bukti} alt="Pratinjau bukti" className="mt-3 h-44 w-full rounded-xl border border-slate-200 object-cover" />
                  )}
                  <input className="input mt-3" placeholder="Keterangan (opsional, mis. bayar ke Pak RT tanggal…)"
                    value={buktiForm.keterangan} onChange={(e) => setBuktiForm({ ...buktiForm, keterangan: e.target.value })} />
                  <div className="mt-3 flex gap-2">
                    <button className="btn flex-1" disabled={!buktiForm.bukti}>Kirim Bukti ke RT</button>
                    <button type="button" className="btn-ghost" onClick={() => setBuktiForm(null)}>Batal</button>
                  </div>
                </form>
              )}

              {(data.setoran ?? []).length > 0 && (
                <Kartu>
                  <h2 className="mb-3 font-extrabold text-emerald-950">Status Setoran Saya</h2>
                  <ul className="divide-y divide-slate-100 text-sm">
                    {data.setoran.map((s: any) => (
                      <li key={s.id} className="py-3">
                        <div className="flex items-center justify-between gap-2">
                          <span><strong>PBB {s.tahun}</strong> · {rupiah(s.nominal)}<span className="block text-xs text-slate-400">NOP {s.nop} · {tanggal(s.createdAt)} · {s.sumber === "RT" ? "dikirim RT" : "Anda upload sendiri"}</span></span>
                          <StatusBadge status={s.status} />
                        </div>
                        {s.status === "MENUNGGU_RT" && <p className="mt-1 text-xs text-sky-700">Menunggu RT memastikan uangnya diterima.</p>}
                        {s.status === "MENUNGGU_DESA" && <p className="mt-1 text-xs text-amber-700">RT sudah menerima, menunggu setoran ke desa &amp; verifikasi desa.</p>}
                        {s.status === "DITOLAK" && s.catatanPenolakan && <p className="mt-1 rounded-lg bg-red-50 p-2 text-xs text-red-700">Ditolak: {s.catatanPenolakan}. Silakan perbaiki dan upload ulang.</p>}
                      </li>
                    ))}
                  </ul>
                </Kartu>
              )}

              <div className="grid gap-4">
                {data.kepemilikan.map((k: any) => (
                  <KartuPbb
                    key={k.id}
                    sppt={{ ...k.sppt, kepemilikan: [{ ...k, penduduk: { namaLengkap: p.namaLengkap, nik: p.nik } }] }}
                    pemilik={{ namaLengkap: p.namaLengkap, nik: p.nik }}
                    keterangan={k.keterangan}
                    onTahunBelumBayar={(tag) => setBuktiForm({ nop: k.sppt.nop, tahun: tag.tahun, nominal: tag.nominalPajak, bukti: "", keterangan: "" })}
                    labelTahunBelumBayar="📷 Upload Bukti"
                  />
                ))}
              </div>
              {data.kepemilikan.length === 0 && <Kartu><p className="text-sm text-slate-500">Belum ada objek PBB tertaut ke NIK Anda. Hubungi perangkat desa bila Anda punya SPPT.</p></Kartu>}
            </div>
          )}

          {tab === "surat" && (
            <div className="space-y-4">
              <Kartu>
                <h2 className="font-extrabold text-emerald-950">✉️ Ajukan Surat</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Formnya <strong>sama seperti form template di admin</strong> — pilih jenis surat, isi sendiri field-nya
                  (biodata Anda sudah terisi otomatis, tinggal periksa), lalu <strong>wajib upload foto KTP + foto KK</strong>.
                  Berlaku untuk semua surat, termasuk Keterangan Tanah. Nomor surat terbit setelah diproses desa.
                </p>
                <form className="mt-4 grid gap-3" onSubmit={(e) => {
                  e.preventDefault();
                  const nilai = Object.fromEntries(tplSurat.fields.map((fld) => [fld.kunci, nilaiField(fld.kunci).trim()]));
                  const kurang = tplSurat.fields.filter((fld) => fld.wajib && !nilai[fld.kunci]);
                  if (kurang.length) { setPesan(`Field wajib belum diisi: ${kurang.map((k) => k.label).join(", ")}.`); return; }
                  if (!fotoKtp || !fotoKk) { setPesan("Foto KTP dan foto KK wajib diupload dulu sebelum kirim."); return; }
                  kirim(() => api("/api/surat", {
                    method: "POST",
                    body: JSON.stringify({
                      jenisSurat: tplSurat.nama, kodeKlasifikasi: tplSurat.kodeKlasifikasi,
                      perihal: `${tplSurat.nama} a.n. ${p.namaLengkap}`,
                      keperluan: nilai.keperluan ?? "",
                      template: { templateId: tplSurat.id, nilai, tanggalSurat: new Date().toISOString().slice(0, 10) },
                      fotoKtp, fotoKk,
                    }),
                  }), `Permohonan ${tplSurat.nama} terkirim beserta foto KTP & KK. Pantau statusnya di riwayat bawah.`);
                  setNilaiSurat({}); setFotoKtp(""); setFotoKk("");
                }}>
                  <div><label className="label">Jenis Surat</label>
                    <select className="input" value={tplSurat.id} onChange={(e) => { setTemplateId(e.target.value); setNilaiSurat({}); }}>
                      {templateWarga.map((t) => <option key={t.id} value={t.id}>{t.ikon} {t.nama}</option>)}
                    </select>
                    <p className="mt-1 text-xs text-slate-500">{tplSurat.deskripsi} Ditandatangani {tplSurat.penandatangan}.</p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {tplSurat.fields.map((fld) => (
                      <div key={fld.kunci} className={fld.tipe === "textarea" ? "sm:col-span-2" : ""}>
                        <label className="label">{fld.label}{fld.wajib ? " *" : ""}</label>
                        {fld.tipe === "textarea" ? (
                          <textarea className="input" rows={3} placeholder={fld.placeholder} value={nilaiField(fld.kunci)}
                            onChange={(e) => setNilaiSurat({ ...nilaiSurat, [fld.kunci]: e.target.value })} />
                        ) : fld.tipe === "pilihan" ? (
                          <select className="input" value={nilaiField(fld.kunci)}
                            onChange={(e) => setNilaiSurat({ ...nilaiSurat, [fld.kunci]: e.target.value })}>
                            <option value="">— pilih —</option>
                            {fld.pilihan?.map((o) => <option key={o}>{o}</option>)}
                          </select>
                        ) : (
                          <input className="input" type={fld.tipe === "tanggal" ? "date" : fld.tipe === "angka" ? "number" : "text"}
                            placeholder={fld.placeholder} value={nilaiField(fld.kunci)}
                            onChange={(e) => setNilaiSurat({ ...nilaiSurat, [fld.kunci]: e.target.value })} />
                        )}
                        {fld.bantuan && <p className="mt-1 text-xs text-slate-500">{fld.bantuan}</p>}
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                    <p className="text-sm font-extrabold text-amber-950">📎 Lampiran wajib: foto KTP + foto KK</p>
                    <p className="mt-0.5 text-xs text-amber-800">Untuk verifikasi perangkat desa. Foto hanya dilihat perangkat desa, tidak tampil di portal publik.</p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {([["Foto KTP", fotoKtp, setFotoKtp], ["Foto KK", fotoKk, setFotoKk]] as const).map(([label, foto, setFoto]) => (
                        <div key={label}>
                          <label className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed px-3 py-4 text-center text-sm font-bold transition active:scale-[0.98] ${foto ? "border-teal-500 bg-teal-50 text-teal-800" : "border-amber-300 bg-white text-slate-600"}`}>
                            <span className="text-2xl" aria-hidden>{foto ? "✅" : "📷"}</span>
                            {foto ? `${label} terupload — ketuk untuk ganti` : `Upload ${label} *`}
                            <input type="file" accept="image/*" capture="environment" className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0]; e.target.value = "";
                                if (file) { try { setFoto(await fotoKeDataUrl(file, 1200, 0.75)); } catch { setPesan(`Foto ${label} gagal diproses, coba foto lain.`); } }
                              }} />
                          </label>
                          {foto && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={foto} alt={`Pratinjau ${label}`} className="mt-2 h-36 w-full rounded-xl border border-slate-200 object-cover" />
                          )}
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-xs font-semibold text-amber-900">
                      {fotoKtp && fotoKk ? "✅ KTP + KK lengkap, siap kirim." : `Belum lengkap: ${[!fotoKtp && "foto KTP", !fotoKk && "foto KK"].filter(Boolean).join(" dan ")} masih kosong.`}
                    </p>
                  </div>

                  <button className="btn !py-3.5" disabled={!fotoKtp || !fotoKk}>
                    {fotoKtp && fotoKk ? `Kirim Permohonan ${tplSurat.nama}` : "Upload KTP + KK dulu untuk mengirim"}
                  </button>
                </form>
              </Kartu>
              <Kartu>
                <h2 className="mb-3 font-extrabold text-emerald-950">Riwayat Surat Saya</h2>
                {data.surat.length === 0 ? <p className="text-sm text-slate-500">Belum ada surat.</p> : (
                  <ul className="divide-y divide-slate-100 text-sm">
                    {data.surat.map((s: any) => {
                      const tplPerbaiki = s.isiSuratJson?.template?.templateId ? templateById(s.isiSuratJson.template.templateId) : undefined;
                      return (
                      <li key={s.id} className="py-3">
                        <div className="flex items-center justify-between gap-3">
                          <span><strong>{s.jenisSurat}</strong>
                            <span className="block text-slate-500">{s.nomorSurat ?? "Nomor terbit setelah diproses"} · {tanggal(s.createdAt)}</span>
                            {(s.adaFotoKtp || s.adaFotoKk) && <span className="mt-0.5 block text-xs font-semibold text-teal-700">📎 Lampiran KTP{s.adaFotoKk ? " + KK" : ""} diterima desa</span>}
                            {s.kodeTiket && <span className="mt-0.5 block text-xs text-slate-500">Kode tiket cek status: <strong className="font-mono">{s.kodeTiket}</strong></span>}
                          </span>
                          <StatusBadge status={s.statusPengajuan} />
                        </div>
                        {s.statusPengajuan === "PERLU_PERBAIKAN" && (
                          <div className="mt-2.5 rounded-2xl border border-orange-200 bg-orange-50 p-3.5">
                            <p className="text-sm font-extrabold text-orange-950">↩️ Desa meminta perbaikan</p>
                            {s.catatanAdmin && <p className="mt-1 text-sm text-orange-900">“{s.catatanAdmin}”</p>}
                            <p className="mt-1 text-xs text-orange-800">Betulkan isiannya di bawah, lalu kirim ulang. Foto KTP/KK lama tetap dipakai kecuali Anda ganti.</p>
                            {perbaiki?.id !== s.id ? (
                              <button className="mt-2.5 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white transition active:scale-95"
                                onClick={() => setPerbaiki({ id: s.id, nilai: { ...(s.isiSuratJson?.template?.nilai ?? {}) }, fotoKtp: "", fotoKk: "" })}>
                                ✏️ Perbaiki & Kirim Ulang
                              </button>
                            ) : (
                              <form className="mt-3 grid gap-3" onSubmit={(e) => {
                                e.preventDefault();
                                kirim(() => api("/api/surat", {
                                  method: "PATCH",
                                  body: JSON.stringify({ id: s.id, nilai: perbaiki.nilai, ...(perbaiki.fotoKtp ? { fotoKtp: perbaiki.fotoKtp } : {}), ...(perbaiki.fotoKk ? { fotoKk: perbaiki.fotoKk } : {}) }),
                                }), "Perbaikan terkirim. Surat Anda kembali ke antrean desa.");
                                setPerbaiki(null);
                              }}>
                                {tplPerbaiki && (
                                  <div className="grid gap-3 sm:grid-cols-2">
                                    {tplPerbaiki.fields.map((fld) => (
                                      <div key={fld.kunci} className={fld.tipe === "textarea" ? "sm:col-span-2" : ""}>
                                        <label className="label">{fld.label}{fld.wajib ? " *" : ""}</label>
                                        {fld.tipe === "textarea" ? (
                                          <textarea className="input" rows={3} value={perbaiki.nilai[fld.kunci] ?? ""}
                                            onChange={(e) => setPerbaiki({ ...perbaiki, nilai: { ...perbaiki.nilai, [fld.kunci]: e.target.value } })} />
                                        ) : fld.tipe === "pilihan" ? (
                                          <select className="input" value={perbaiki.nilai[fld.kunci] ?? ""}
                                            onChange={(e) => setPerbaiki({ ...perbaiki, nilai: { ...perbaiki.nilai, [fld.kunci]: e.target.value } })}>
                                            <option value="">— pilih —</option>
                                            {fld.pilihan?.map((o) => <option key={o}>{o}</option>)}
                                          </select>
                                        ) : (
                                          <input className="input" type={fld.tipe === "tanggal" ? "date" : fld.tipe === "angka" ? "number" : "text"}
                                            value={perbaiki.nilai[fld.kunci] ?? ""} readOnly={fld.kunci === "nik"}
                                            onChange={(e) => setPerbaiki({ ...perbaiki, nilai: { ...perbaiki.nilai, [fld.kunci]: e.target.value } })} />
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}
                                <div className="grid gap-2 sm:grid-cols-2">
                                  {([["Ganti Foto KTP (opsional)", "fotoKtp"], ["Ganti Foto KK (opsional)", "fotoKk"]] as const).map(([label, kunci]) => (
                                    <label key={kunci} className="btn-ghost cursor-pointer text-center">📷 {perbaiki[kunci] ? `${label.split(" (")[0]} baru terupload` : label}
                                      <input type="file" accept="image/*" capture="environment" className="hidden"
                                        onChange={async (e) => {
                                          const file = e.target.files?.[0]; e.target.value = "";
                                          if (file) { try { const url = await fotoKeDataUrl(file, 1200, 0.75); setPerbaiki((f: any) => ({ ...f, [kunci]: url })); } catch { setPesan("Foto gagal diproses."); } }
                                        }} />
                                    </label>
                                  ))}
                                </div>
                                <div className="flex gap-2">
                                  <button className="btn flex-1 !bg-orange-600">Kirim Ulang ke Desa</button>
                                  <button type="button" className="btn-ghost" onClick={() => setPerbaiki(null)}>Batal</button>
                                </div>
                              </form>
                            )}
                          </div>
                        )}
                        {s.statusPengajuan === "SELESAI" && s.kodeVerifikasi && (
                          <div className="mt-3 flex flex-wrap items-center gap-4 rounded-2xl border border-teal-100 bg-teal-50/60 p-3.5">
                            <QrVerifikasi kode={s.kodeVerifikasi} ukuran={96} />
                            <p className="min-w-48 flex-1 text-sm leading-relaxed text-teal-950">
                              <strong>✅ QR verifikasi keaslian surat.</strong> Siapa pun yang menerima surat ini bisa
                              memindai QR-nya untuk membuktikan surat resmi terbit dari desa — tanpa melihat NIK/isi surat Anda.
                            </p>
                          </div>
                        )}
                        {s.statusPengajuan === "DITOLAK" && s.catatanAdmin && (
                          <p className="mt-2 rounded-xl bg-red-50 p-2.5 text-xs font-semibold text-red-800">Ditolak desa: {s.catatanAdmin} Silakan ajukan baru bila sudah sesuai.</p>
                        )}
                      </li>
                      );
                    })}
                  </ul>
                )}
              </Kartu>
            </div>
          )}

          {tab === "ojek" && <PanelOjek />}

          {tab === "toko" && (
            <div className="space-y-4">
              <Kartu>
                <h2 className="font-extrabold text-emerald-950">🛍️ Jual Produk di Marketplace Desa</h2>
                <p className="mt-1 text-sm text-slate-500">Produk tampil di portal publik setelah disetujui admin desa. Pembeli menghubungi Anda langsung lewat WhatsApp.</p>
                <form className="mt-3 grid gap-3" onSubmit={(e) => {
                  e.preventDefault();
                  kirim(() => api("/api/marketplace", { method: "POST", body: JSON.stringify({ ...produkForm, harga: Number(produkForm.harga) }) }),
                    "Produk terkirim, menunggu persetujuan admin desa. Statusnya terlihat di bawah.");
                  setProdukForm({ namaProduk: "", kategori: "Makanan & Minuman", harga: "", satuan: "pcs", stok: "", deskripsi: "", noWa: produkForm.noWa, gambarUrl: "" });
                }}>
                  <div><label className="label">Nama Produk</label><input className="input" required placeholder="mis. Keripik Singkong Balado 200 gram" value={produkForm.namaProduk} onChange={(e) => setProdukForm({ ...produkForm, namaProduk: e.target.value })} /></div>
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
                  <div><label className="label">Nomor WhatsApp untuk Pemesanan</label><input className="input" required placeholder="08…" inputMode="tel" value={produkForm.noWa} onChange={(e) => setProdukForm({ ...produkForm, noWa: e.target.value })} /></div>
                  <label className="btn-ghost cursor-pointer">📷 Foto Produk (disarankan)
                    <input type="file" accept="image/*" capture="environment" className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0]; e.target.value = "";
                        if (file) { try { const url = await fotoKeDataUrl(file); setProdukForm((f) => ({ ...f, gambarUrl: url })); } catch { setPesan("Foto gagal diproses."); } }
                      }} />
                  </label>
                  {produkForm.gambarUrl && <GambarKonten src={produkForm.gambarUrl} judul="Pratinjau produk" tinggi="h-40" />}
                  <button className="btn">Kirim Produk untuk Disetujui</button>
                </form>
              </Kartu>
              <Kartu>
                <h2 className="mb-3 font-extrabold text-emerald-950">Produk Saya</h2>
                {(data.produkSaya ?? []).length === 0 ? <p className="text-sm text-slate-500">Belum ada produk. Yuk jualan pertama Anda!</p> : (
                  <ul className="divide-y divide-slate-100 text-sm">
                    {data.produkSaya.map((pr: any) => (
                      <li key={pr.id} className="flex items-center justify-between gap-3 py-2.5">
                        <span><strong>{pr.namaProduk}</strong><span className="block text-slate-500">{rupiah(pr.harga)} /{pr.satuan}{pr.catatanAdmin ? ` · ${pr.catatanAdmin}` : ""}</span></span>
                        <StatusBadge status={pr.status} />
                      </li>
                    ))}
                  </ul>
                )}
                <Link href="/marketplace" className="mt-3 inline-block text-sm font-bold text-teal-700 hover:underline">Lihat Marketplace Desa →</Link>
              </Kartu>
            </div>
          )}

          {tab === "laporan" && (
            <div className="space-y-4">
              <Kartu>
                <h2 className="font-extrabold text-emerald-950">📣 Laporan / Pengaduan ke Desa</h2>
                <p className="mt-1 text-sm text-slate-500">Lampu jalan mati, jalan rusak, drainase, keamanan, layanan — sampaikan di sini, tanggapan desa terlihat di riwayat bawah.</p>
                <form className="mt-3 grid gap-3" onSubmit={(e) => {
                  e.preventDefault();
                  kirim(() => api("/api/laporan", { method: "POST", body: JSON.stringify({ ...laporanForm, fotoGambar: laporanForm.fotoGambar || null }) }), "Laporan terkirim ke perangkat desa.");
                  setLaporanForm({ ...laporanForm, judul: "", isi: "", lokasi: "", fotoGambar: "" });
                }}>
                  <div><label className="label">Kategori</label>
                    <select className="input" value={laporanForm.kategori} onChange={(e) => setLaporanForm({ ...laporanForm, kategori: e.target.value })}>
                      {["Infrastruktur", "Keamanan", "Kebersihan", "Pelayanan", "Bansos", "Lainnya"].map((k) => <option key={k}>{k}</option>)}
                    </select></div>
                  <div><label className="label">Judul Laporan</label><input className="input" required placeholder="mis. Lampu jalan mati di dekat pos ronda" value={laporanForm.judul} onChange={(e) => setLaporanForm({ ...laporanForm, judul: e.target.value })} /></div>
                  <div><label className="label">Isi Laporan</label><textarea className="input" rows={4} required value={laporanForm.isi} onChange={(e) => setLaporanForm({ ...laporanForm, isi: e.target.value })} /></div>
                  <div><label className="label">Lokasi</label><input className="input" placeholder={`mis. ${p.dusun} RT ${p.rt}/RW ${p.rw}, dekat…`} value={laporanForm.lokasi} onChange={(e) => setLaporanForm({ ...laporanForm, lokasi: e.target.value })} /></div>
                  <div>
                    <label className="label">Foto Kejadian <span className="font-normal text-slate-400">(opsional — boleh tanpa foto)</span></label>
                    <label className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed px-3 py-4 text-center text-sm font-bold transition active:scale-[0.98] ${laporanForm.fotoGambar ? "border-teal-500 bg-teal-50 text-teal-800" : "border-slate-300 bg-slate-50 text-slate-600"}`}>
                      <span className="text-2xl" aria-hidden>{laporanForm.fotoGambar ? "✅" : "📷"}</span>
                      {laporanForm.fotoGambar ? "Foto terlampir — ketuk untuk ganti" : "Ambil / Pilih Foto (opsional)"}
                      <input type="file" accept="image/*" capture="environment" className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0]; e.target.value = "";
                          if (file) { try { const url = await fotoKeDataUrl(file); setLaporanForm((f) => ({ ...f, fotoGambar: url })); } catch { setPesan("Foto gagal diproses, laporan tetap bisa dikirim tanpa foto."); } }
                        }} />
                    </label>
                    {laporanForm.fotoGambar && (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={laporanForm.fotoGambar} alt="Pratinjau foto laporan" className="mt-2 h-44 w-full rounded-xl border border-slate-200 object-cover" />
                        <button type="button" className="mt-1.5 text-xs font-bold text-red-600 hover:underline"
                          onClick={() => setLaporanForm({ ...laporanForm, fotoGambar: "" })}>Hapus foto (kirim tanpa foto)</button>
                      </>
                    )}
                  </div>
                  <button className="btn !py-3.5">Kirim Laporan</button>
                </form>
              </Kartu>
              <Kartu>
                <h2 className="mb-3 font-extrabold text-emerald-950">Laporan Saya</h2>
                {(data.laporanSaya ?? []).length === 0 ? <p className="text-sm text-slate-500">Belum ada laporan.</p> : (
                  <ul className="divide-y divide-slate-100 text-sm">
                    {data.laporanSaya.map((l: any) => (
                      <li key={l.id} className="py-3">
                        <div className="flex items-center justify-between gap-2">
                          <strong>{l.judul}</strong><StatusBadge status={l.status} />
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400">{l.kategori} · {tanggal(l.createdAt)}{l.lokasi ? ` · 📍 ${l.lokasi}` : ""}{l.kodeTiket ? <> · kode tiket <strong className="font-mono">{l.kodeTiket}</strong></> : ""}</p>
                        {l.fotoGambar && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={l.fotoGambar} alt={`Foto laporan: ${l.judul}`} className="mt-2 h-36 w-full rounded-xl border border-slate-200 object-cover" />
                        )}
                        <p className="mt-1.5 text-sm text-slate-600">{l.isi}</p>
                        {l.tanggapan && <p className="mt-1.5 rounded-lg bg-teal-50 p-2.5 text-teal-900">Tanggapan desa: {l.tanggapan}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </Kartu>
            </div>
          )}

          {tab === "akun" && (
            <div className="space-y-4">
              <Kartu>
                <h2 className="mb-3 font-extrabold text-emerald-950">Profil Saya</h2>
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  {[["Nama", p.namaLengkap], ["NIK", p.nik], ["No. KK", p.noKk], ["Tempat, Tanggal Lahir", `${p.tempatLahir}, ${tanggal(p.tanggalLahir)}`],
                    ["Jenis Kelamin", p.jenisKelamin], ["Agama", p.agama], ["Pendidikan", p.pendidikan], ["Pekerjaan", p.pekerjaan],
                    ["Status Perkawinan", p.statusPerkawinan], ["Hubungan Keluarga", p.hubunganKeluarga],
                    ["Alamat", p.alamatLengkap], ["Wilayah", `${p.dusun} RT ${p.rt}/RW ${p.rw}`]].map(([k, v]) => (
                    <div key={k}><dt className="text-slate-500">{k}</dt><dd className="font-semibold">{v}</dd></div>
                  ))}
                </dl>
              </Kartu>
              <Kartu>
                <h2 className="font-extrabold text-emerald-950">Anggota Keluarga (1 KK)</h2>
                <p className="mt-1 mb-3 text-xs text-slate-500">NIK setiap anggota keluarga — kepala keluarga, istri/suami, anak, dan lainnya. Ketuk tombol salin bila perlu mengisi formulir.</p>
                <ul className="space-y-2.5 text-sm">
                  {data.anggotaKk.map((a: any) => (
                    <li key={a.nik} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-emerald-950">{a.namaLengkap}{a.nik === p.nik ? " (Anda)" : ""}</span>
                        <span className="flex items-center gap-1.5">
                          <span className="badge bg-teal-100 text-teal-800">{a.hubunganKeluarga}</span>
                          {a.statusPenduduk && a.statusPenduduk !== "AKTIF" && <StatusBadge status={a.statusPenduduk} />}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">NIK</span>
                        <span className="font-mono text-[15px] font-bold tracking-wider text-slate-800">{a.nik}</span>
                        <button
                          type="button"
                          className="rounded-lg bg-white px-2 py-1 text-xs font-bold text-teal-700 ring-1 ring-teal-200 transition active:scale-95"
                          onClick={async () => {
                            try { await navigator.clipboard.writeText(a.nik); setPesan(`NIK ${a.namaLengkap} tersalin.`); }
                            catch { setPesan(`NIK ${a.namaLengkap}: ${a.nik}`); }
                          }}
                        >📋 Salin</button>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500">
                        {a.jenisKelamin ? `${a.jenisKelamin} · ` : ""}Lahir {tanggal(a.tanggalLahir)}
                        {a.statusPenduduk === "PINDAH" && a.tanggalStatus ? ` · Pindah ${tanggal(a.tanggalStatus)}${a.tujuanPindah ? ` ke ${a.tujuanPindah}` : ""}` : ""}
                        {a.statusPenduduk === "MENINGGAL" && a.tanggalStatus ? ` · Meninggal ${tanggal(a.tanggalStatus)}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              </Kartu>
              <Kartu>
                <h2 className="mb-3 font-extrabold text-emerald-950">🤝 Bantuan Sosial Saya</h2>
                {data.bansos.length === 0 ? <p className="text-sm text-slate-500">Tidak ada bantuan sosial tercatat atas nama Anda.</p> : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {data.bansos.map((b: any) => (
                      <div key={b.id} className="rounded-2xl bg-teal-50/70 p-4 ring-1 ring-teal-100">
                        <span className="badge bg-teal-100 text-teal-800">{b.jenisBantuan.replaceAll("_", "-")}</span>
                        <p className="mt-2 text-sm">Nomor kartu: <strong>{b.nomorKartu ?? "-"}</strong></p>
                        <p className="text-sm text-slate-500">Sejak {b.tahunMulai} · {b.statusAktif ? "Aktif" : "Nonaktif"}</p>
                        {b.keterangan && <p className="mt-1 text-xs text-slate-500">{b.keterangan}</p>}
                        {(b.penyaluran ?? []).length > 0 && (
                          <div className="mt-2.5 border-t border-teal-100 pt-2">
                            <p className="text-xs font-extrabold text-teal-900">Riwayat penyaluran</p>
                            <ul className="mt-1 space-y-1 text-xs text-slate-600">
                              {b.penyaluran.map((s: any) => (
                                <li key={s.id} className="flex flex-wrap justify-between gap-2">
                                  <span>{tanggal(s.tanggal)} · {s.bentuk}{s.keterangan ? ` · ${s.keterangan}` : ""}</span>
                                  {s.nominal != null && <strong>{rupiah(s.nominal)}</strong>}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Kartu>
              <Kartu>
                <h2 className="font-extrabold text-emerald-950">Ajukan Pembaruan Data</h2>
                <form onSubmit={(e) => { e.preventDefault(); kirim(() => api("/api/pengajuan", { method: "POST", body: JSON.stringify({ perubahan: { [ubahForm.field]: ubahForm.nilai }, alasan: ubahForm.alasan }) }), "Usulan pembaruan data terkirim, menunggu persetujuan perangkat desa."); setUbahForm({ ...ubahForm, nilai: "", alasan: "" }); }} className="mt-3 grid gap-3 sm:grid-cols-3">
                  <select className="input" value={ubahForm.field} onChange={(e) => setUbahForm({ ...ubahForm, field: e.target.value })}>
                    <option value="pekerjaan">Pekerjaan</option><option value="pendidikan">Pendidikan</option>
                    <option value="statusPerkawinan">Status Perkawinan</option><option value="alamatLengkap">Alamat</option>
                  </select>
                  <input className="input" placeholder="Nilai baru" value={ubahForm.nilai} onChange={(e) => setUbahForm({ ...ubahForm, nilai: e.target.value })} required />
                  <input className="input" placeholder="Alasan" value={ubahForm.alasan} onChange={(e) => setUbahForm({ ...ubahForm, alasan: e.target.value })} required />
                  <button className="btn sm:col-span-3">Kirim Usulan</button>
                </form>
                {data.pengajuan.length > 0 && (
                  <ul className="mt-4 space-y-2 text-sm">
                    {data.pengajuan.map((x: any) => <li key={x.id} className="flex justify-between gap-2"><span>{x.alasan}</span><StatusBadge status={x.status} /></li>)}
                  </ul>
                )}
              </Kartu>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </ShellWarga>
  );
}
