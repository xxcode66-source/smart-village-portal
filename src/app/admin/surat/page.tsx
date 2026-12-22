"use client";
import { useEffect, useState } from "react";
import { ShellAdmin, Kartu, Loading, ErrorBox, StatusBadge, ModalGambarZoom, api } from "@/components/ui";
import { tanggal, NAMA_DESA } from "@/lib/format";
import { FormTemplateSurat, PreviewSurat, type PayloadTemplate } from "@/components/template-surat";
import { QrVerifikasi } from "@/components/qr";
import { templateById } from "@/lib/template-surat";

/* eslint-disable @typescript-eslint/no-explicit-any */
const JENIS = [
  ["Surat Keterangan Domisili", "470"], ["Surat Keterangan Usaha", "510"], ["SKTM", "460"],
  ["Surat Keterangan Kelahiran", "474"], ["Surat Keterangan Kematian", "474"],
  ["Surat Pengantar Nikah", "474"], ["SK Kepala Desa", "140"], ["Lainnya", "470"],
] as const;

export default function SuratPage() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [form, setForm] = useState({ jenisSurat: JENIS[0][0] as string, kodeKlasifikasi: JENIS[0][1] as string, nikPemohon: "", perihal: "", keperluan: "" });
  const [pemohon, setPemohon] = useState<any>(null);
  const [preview, setPreview] = useState<any>(null);
  const [tab, setTab] = useState<"template" | "manual">("template");
  const [lampiranZoom, setLampiranZoom] = useState<any>(null);
  // v9: panel Minta Perbaikan/Tolak (wajib alasan) + panel Edit isian admin.
  const [aksiSurat, setAksiSurat] = useState<any>(null); // {id, status, catatan}
  const [editSurat, setEditSurat] = useState<any>(null); // {id, perihal, keperluan, nilai}

  async function terbitkanTemplate(p: PayloadTemplate) {
    const kirim = (nikPemohon: string) => api<any>("/api/surat", {
      method: "POST",
      body: JSON.stringify({
        jenisSurat: p.jenisSurat, kodeKlasifikasi: p.kodeKlasifikasi, perihal: p.perihal, nikPemohon,
        keperluan: p.nilai.keperluan ?? "",
        template: { templateId: p.templateId, nilai: p.nilai, penandatangan: p.penandatangan, tanggalSurat: p.tanggalSurat },
      }),
    });
    let d: any;
    try { d = await kirim(p.nikPemohon); }
    catch (e) {
      // NIK belum ada di data penduduk: surat tetap terbit, tanpa tautan pemohon.
      if (p.nikPemohon && e instanceof Error && /tidak ada di data penduduk|di luar wilayah/.test(e.message)) d = await kirim("");
      else throw e;
    }
    setPesan(`Surat terbit dengan nomor ${d.surat.nomorSurat}.`);
    setPreview(d.surat);
    muat();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function muat() {
    try { setData(await api("/api/surat")); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); }
  }
  useEffect(() => { muat(); }, []);

  async function cariPemohon(nik: string) {
    setForm((f) => ({ ...f, nikPemohon: nik }));
    if (/^\d{16}$/.test(nik)) {
      try { const d = await api<any>(`/api/penduduk/${nik}`); setPemohon(d.penduduk); }
      catch { setPemohon(null); }
    } else setPemohon(null);
  }

  async function buat(e: React.FormEvent) {
    e.preventDefault(); setPesan("");
    try {
      const d = await api<any>("/api/surat", { method: "POST", body: JSON.stringify(form) });
      setPesan(`Surat terbit dengan nomor ${d.surat.nomorSurat}.`);
      setPreview({ ...d.surat, pemohon });
      muat();
    } catch (err) { setPesan(err instanceof Error ? err.message : "Gagal membuat surat."); }
  }

  async function proses(id: number, status: string, catatan = "") {
    setPesan("");
    try {
      const d = await api<any>("/api/surat", { method: "PATCH", body: JSON.stringify({ id, status, catatan }) });
      setPesan(
        status === "SELESAI" ? `Selesai. Nomor surat: ${d.surat.nomorSurat}`
        : status === "PERLU_PERBAIKAN" ? "Dikembalikan ke warga untuk diperbaiki — catatan Anda terlihat di portal warga, warga bisa betulkan lalu kirim ulang."
        : status === "DITOLAK" ? "Pengajuan ditolak. Alasannya terlihat oleh warga."
        : "Status diubah ke DIPROSES.");
      setAksiSurat(null);
      muat();
    } catch (err) { setPesan(err instanceof Error ? err.message : "Gagal memproses."); }
  }

  function bukaEdit(s: any) {
    setAksiSurat(null);
    setEditSurat({
      id: s.id, perihal: s.perihal ?? "", keperluan: s.isiSuratJson?.keperluan ?? "",
      isi: s.isiSuratJson?.isi ?? "",
      nilai: { ...(s.isiSuratJson?.template?.nilai ?? {}) },
      templateId: s.isiSuratJson?.template?.templateId ?? null,
    });
  }

  async function simpanEdit() {
    setPesan("");
    try {
      const d = await api<any>("/api/surat", {
        method: "PATCH",
        body: JSON.stringify({ id: editSurat.id, edit: { perihal: editSurat.perihal, keperluan: editSurat.keperluan, isi: editSurat.isi, nilai: editSurat.nilai } }),
      });
      setPesan(`Isian surat diperbaiki admin (${(d.fieldDiubah ?? []).join(", ")}). Perubahan tercatat atas nama Anda.`);
      setEditSurat(null);
      muat();
    } catch (err) { setPesan(err instanceof Error ? err.message : "Gagal menyimpan edit."); }
  }

  const rt = data?.role === "RT";
  return (
    <ShellAdmin judul={rt ? "Riwayat Surat Warga Saya" : "Persuratan & SK"}>
      {pesan && <p className="no-print mb-4 rounded-xl bg-teal-50 p-3 text-sm text-teal-900">{pesan}</p>}
      {error && <ErrorBox pesan={error} />}

      {rt && (
        <p className="no-print mb-5 rounded-2xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900">
          Ini <strong>riwayat surat masyarakat RT Anda</strong> saja — surat yang diajukan/dibuat untuk warga RT Anda.
          Penerbitan &amp; pemrosesan surat dilakukan perangkat desa, jadi di backend RT tidak ada form buat surat.
        </p>
      )}
      {!rt && (
      <div className="no-print mb-5 flex flex-wrap gap-2">
        {([["template", "📄 Template Surat"], ["manual", "✍️ Buat Manual & Antrean"]] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${tab === id ? "bg-teal-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-teal-50"}`}>
            {label}
          </button>
        ))}
      </div>
      )}

      {preview?.isiSuratJson?.template && templateById(preview.isiSuratJson.template.templateId) && (
        <div className="mb-6">
          <PreviewSurat
            template={templateById(preview.isiSuratJson.template.templateId)!}
            nilai={preview.isiSuratJson.template.nilai ?? {}}
            nomorSurat={preview.nomorSurat}
            penandatangan={preview.isiSuratJson.template.penandatangan ?? { jabatan: "Kepala Desa", nama: "" }}
            tanggalSurat={preview.isiSuratJson.template.tanggalSurat ?? ""}
            kodeVerifikasi={preview.statusPengajuan === "SELESAI" ? preview.kodeVerifikasi : null}
          />
          <div className="no-print mt-4 flex justify-center gap-2">
            <button className="btn" onClick={() => window.print()}>Cetak / Simpan PDF</button>
            <button className="btn-ghost" onClick={() => setPreview(null)}>Tutup Preview</button>
          </div>
        </div>
      )}

      {!rt && tab === "template" && !preview?.isiSuratJson?.template && (
        <FormTemplateSurat onTerbitkan={terbitkanTemplate} />
      )}

      {preview && !preview.isiSuratJson?.template && (
        <div className="card print-area mb-6">
          <div className="border-b-4 border-double border-slate-800 pb-3 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/lambang/garuda-pancasila.jpg" alt="Lambang Garuda Pancasila" className="mx-auto h-20 w-20 object-contain [print-color-adjust:exact] sm:h-24 sm:w-24" />
            <p className="mt-2 text-lg font-extrabold tracking-wide uppercase sm:text-xl">Kepala Desa Kasomalang Kulon</p>
            <p className="text-base font-bold tracking-wide uppercase">Kecamatan Kasomalang</p>
            <p className="text-base font-bold tracking-wide uppercase">Kabupaten Subang</p>
          </div>
          <h2 className="mt-6 text-center font-extrabold underline">{preview.jenisSurat.toUpperCase()}</h2>
          <p className="text-center text-sm">Nomor: {preview.nomorSurat ?? "-"}</p>
          <div className="mx-auto mt-6 max-w-2xl space-y-3 text-sm leading-relaxed">
            <p>Yang bertanda tangan di bawah ini, Kepala {NAMA_DESA}, menerangkan bahwa:</p>
            {preview.pemohon ? (
              <table className="ml-6"><tbody>
                {[["Nama", preview.pemohon.namaLengkap], ["NIK", preview.pemohon.nik], ["Tempat/Tgl Lahir", `${preview.pemohon.tempatLahir}, ${tanggal(preview.pemohon.tanggalLahir)}`], ["Pekerjaan", preview.pemohon.pekerjaan], ["Alamat", preview.pemohon.alamatLengkap]].map(([k, v]) => <tr key={k}><td className="pr-4">{k}</td><td>: {v}</td></tr>)}
              </tbody></table>
            ) : <p className="ml-6">{preview.perihal}</p>}
            <p>{preview.isiSuratJson?.keperluan ? `Surat keterangan ini dibuat untuk keperluan: ${preview.isiSuratJson.keperluan}.` : "Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya."}</p>
          </div>
          <div className="mx-auto mt-10 flex max-w-2xl items-end justify-between gap-6 text-sm">
            {preview.statusPengajuan === "SELESAI" && preview.kodeVerifikasi ? <QrVerifikasi kode={preview.kodeVerifikasi} ukuran={96} /> : <span />}
            <div className="text-left">
            <p>{NAMA_DESA}, {tanggal(new Date())}</p>
            <p className="mt-1">Kepala Desa</p>
            <p className="mt-16 font-bold underline">( ______________________ )</p>
            <p className="text-xs text-slate-500">Tanda tangan basah & stempel</p>
            </div>
          </div>
          <div className="no-print mt-6 flex justify-center gap-2">
            <button className="btn" onClick={() => window.print()}>Cetak / Simpan PDF</button>
            <button className="btn-ghost" onClick={() => setPreview(null)}>Tutup Preview</button>
          </div>
        </div>
      )}

      {!rt && tab === "manual" && (
      <div className="no-print grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Kartu>
            <h2 className="font-bold">Buat Surat (Nomor Otomatis)</h2>
            <form onSubmit={buat} className="mt-3 grid gap-3">
              <div><label className="label">Jenis Surat</label>
                <select className="input" value={form.jenisSurat} onChange={(e) => { const j = JENIS.find(([n]) => n === e.target.value); setForm({ ...form, jenisSurat: e.target.value, kodeKlasifikasi: j?.[1] ?? "470" }); }}>
                  {JENIS.map(([n]) => <option key={n}>{n}</option>)}
                </select></div>
              <div><label className="label">Kode Klasifikasi</label><input className="input" value={form.kodeKlasifikasi} onChange={(e) => setForm({ ...form, kodeKlasifikasi: e.target.value })} /></div>
              <div><label className="label">NIK Pemohon (auto-fill biodata)</label>
                <input className="input" inputMode="numeric" maxLength={16} placeholder="Kosongkan untuk SK umum" value={form.nikPemohon} onChange={(e) => cariPemohon(e.target.value.replace(/\D/g, ""))} />
                {pemohon && <p className="mt-1 text-xs font-semibold text-teal-700">✓ {pemohon.namaLengkap} — {pemohon.dusun} RT {pemohon.rt}/RW {pemohon.rw}</p>}
                {form.nikPemohon.length === 16 && !pemohon && <p className="mt-1 text-xs text-red-600">NIK tidak ditemukan / di luar wilayah Anda.</p>}
              </div>
              <div><label className="label">Perihal</label><input className="input" value={form.perihal} onChange={(e) => setForm({ ...form, perihal: e.target.value })} required /></div>
              <div><label className="label">Keperluan</label><input className="input" value={form.keperluan} onChange={(e) => setForm({ ...form, keperluan: e.target.value })} /></div>
              <button className="btn">Terbitkan Surat</button>
            </form>
          </Kartu>
        </div>
        <div className="lg:col-span-3">
          <Kartu>
            <h2 className="mb-3 font-bold">Antrean & Riwayat Surat</h2>
            {!data && <Loading />}
            {data && (data.surat.length === 0 ? <p className="text-sm text-slate-500">Belum ada surat.</p> : (
              <ul className="divide-y divide-slate-100 text-sm">
                {data.surat.map((s: any) => (
                  <li key={s.id} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span><strong>{s.jenisSurat}</strong><span className="block text-slate-500">{s.nomorSurat ?? "belum bernomor"} · {s.pemohon ? `${s.pemohon.namaLengkap} (${s.pemohon.nik})` : "SK umum"} · {tanggal(s.createdAt)}</span></span>
                      <StatusBadge status={s.statusPengajuan} />
                    </div>
                    {(s.fotoKtp || s.fotoKk) && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {[["Foto KTP", s.fotoKtp], ["Foto KK", s.fotoKk]].filter(([, src]) => src).map(([label, src]) => (
                          <button key={label} type="button" onClick={() => setLampiranZoom({ src, judul: `${label} — ${s.jenisSurat}` })}
                            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1.5 pr-3 text-xs font-bold text-teal-800 transition active:scale-95">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={src} alt={label} className="h-10 w-14 rounded-lg object-cover" /> {label} · zoom
                          </button>
                        ))}
                      </div>
                    )}
                    {s.catatanAdmin && ["PERLU_PERBAIKAN", "DITOLAK"].includes(s.statusPengajuan) && (
                      <p className={`mt-2 rounded-xl p-2.5 text-xs font-semibold ${s.statusPengajuan === "DITOLAK" ? "bg-red-50 text-red-800" : "bg-orange-50 text-orange-900"}`}>
                        {s.statusPengajuan === "DITOLAK" ? "Alasan penolakan" : "Catatan perbaikan untuk warga"}: {s.catatanAdmin}
                      </p>
                    )}
                    {s.terakhirDieditOleh && (
                      <p className="mt-1.5 text-xs text-slate-500">✏️ Terakhir diedit admin oleh {s.terakhirDieditOleh}{s.terakhirDieditPada ? ` · ${tanggal(s.terakhirDieditPada)}` : ""}</p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-2">
                      {s.statusPengajuan === "DIAJUKAN_WARGA" && <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => proses(s.id, "DIPROSES")}>Proses</button>}
                      {s.statusPengajuan === "PERLU_PERBAIKAN" && <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => proses(s.id, "DIPROSES")}>Ambil Alih & Proses</button>}
                      {["DIAJUKAN_WARGA", "DIPROSES"].includes(s.statusPengajuan) && <button className="btn !px-3 !py-1.5 text-xs" onClick={() => proses(s.id, "SELESAI")}>Selesaikan + Nomor</button>}
                      {["DIAJUKAN_WARGA", "DIPROSES"].includes(s.statusPengajuan) && (
                        <button className="rounded-xl bg-orange-100 px-3 py-1.5 text-xs font-bold text-orange-900 transition active:scale-95"
                          onClick={() => { setEditSurat(null); setAksiSurat({ id: s.id, status: "PERLU_PERBAIKAN", catatan: "" }); }}>↩️ Minta Perbaikan</button>
                      )}
                      {!["SELESAI", "DITOLAK"].includes(s.statusPengajuan) && (
                        <>
                          <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => bukaEdit(s)}>✏️ Edit Isian</button>
                          <button className="rounded-xl bg-red-100 px-3 py-1.5 text-xs font-bold text-red-800 transition active:scale-95"
                            onClick={() => { setEditSurat(null); setAksiSurat({ id: s.id, status: "DITOLAK", catatan: "" }); }}>✕ Tolak</button>
                        </>
                      )}
                      <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setPreview(s)}>Preview / Cetak</button>
                    </div>
                    {aksiSurat?.id === s.id && (
                      <div className={`mt-3 rounded-2xl border p-3.5 ${aksiSurat.status === "DITOLAK" ? "border-red-200 bg-red-50/60" : "border-orange-200 bg-orange-50/60"}`}>
                        <p className="text-sm font-extrabold">{aksiSurat.status === "DITOLAK" ? "Tolak pengajuan ini?" : "Minta warga memperbaiki isian"}</p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {aksiSurat.status === "DITOLAK"
                            ? "Penolakan bersifat final. Alasan wajib diisi dan terlihat oleh warga."
                            : "Catatan wajib diisi dan terlihat warga. Warga membetulkan isiannya di portal lalu kirim ulang — tidak mulai dari nol."}
                        </p>
                        <textarea className="input mt-2.5" rows={3} autoFocus
                          placeholder={aksiSurat.status === "DITOLAK" ? "Alasan penolakan (wajib), mis. KTP tidak cocok dengan pemohon…" : "Apa yang harus dibetulkan (wajib), mis. batas tanah sebelah utara masih kosong / salah…"}
                          value={aksiSurat.catatan} onChange={(e) => setAksiSurat({ ...aksiSurat, catatan: e.target.value })} />
                        <div className="mt-2.5 flex gap-2">
                          <button className={`rounded-xl px-4 py-2 text-sm font-bold text-white transition active:scale-95 disabled:opacity-40 ${aksiSurat.status === "DITOLAK" ? "bg-red-600" : "bg-orange-600"}`}
                            disabled={aksiSurat.catatan.trim().length < 3}
                            onClick={() => proses(s.id, aksiSurat.status, aksiSurat.catatan.trim())}>
                            {aksiSurat.catatan.trim().length < 3 ? "Isi alasan dulu" : aksiSurat.status === "DITOLAK" ? "Ya, Tolak Pengajuan" : "Kirim ke Warga untuk Diperbaiki"}
                          </button>
                          <button className="btn-ghost text-sm" onClick={() => setAksiSurat(null)}>Batal</button>
                        </div>
                      </div>
                    )}
                    {editSurat?.id === s.id && (
                      <div className="mt-3 rounded-2xl border border-teal-200 bg-teal-50/50 p-3.5">
                        <p className="text-sm font-extrabold">✏️ Edit isian surat (admin)</p>
                        <p className="mt-0.5 text-xs text-slate-600">Betulkan yang salah ketik. Perubahan tercatat atas nama Anda dan hanya bisa sebelum surat selesai/ditolak.</p>
                        <div className="mt-3 grid gap-3">
                          <div><label className="label">Perihal</label>
                            <input className="input" value={editSurat.perihal} onChange={(e) => setEditSurat({ ...editSurat, perihal: e.target.value })} /></div>
                          {editSurat.templateId && templateById(editSurat.templateId) ? (
                            <div className="grid gap-3 sm:grid-cols-2">
                              {templateById(editSurat.templateId)!.fields.map((fld) => (
                                <div key={fld.kunci} className={fld.tipe === "textarea" ? "sm:col-span-2" : ""}>
                                  <label className="label">{fld.label}{fld.wajib ? " *" : ""}</label>
                                  {fld.tipe === "textarea" ? (
                                    <textarea className="input" rows={3} value={editSurat.nilai[fld.kunci] ?? ""}
                                      onChange={(e) => setEditSurat({ ...editSurat, nilai: { ...editSurat.nilai, [fld.kunci]: e.target.value } })} />
                                  ) : fld.tipe === "pilihan" ? (
                                    <select className="input" value={editSurat.nilai[fld.kunci] ?? ""}
                                      onChange={(e) => setEditSurat({ ...editSurat, nilai: { ...editSurat.nilai, [fld.kunci]: e.target.value } })}>
                                      <option value="">— pilih —</option>
                                      {fld.pilihan?.map((o) => <option key={o}>{o}</option>)}
                                    </select>
                                  ) : (
                                    <input className="input" type={fld.tipe === "tanggal" ? "date" : fld.tipe === "angka" ? "number" : "text"}
                                      value={editSurat.nilai[fld.kunci] ?? ""}
                                      onChange={(e) => setEditSurat({ ...editSurat, nilai: { ...editSurat.nilai, [fld.kunci]: e.target.value } })} />
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <>
                              <div><label className="label">Keperluan</label>
                                <input className="input" value={editSurat.keperluan} onChange={(e) => setEditSurat({ ...editSurat, keperluan: e.target.value })} /></div>
                              <div><label className="label">Isi surat</label>
                                <textarea className="input" rows={3} value={editSurat.isi} onChange={(e) => setEditSurat({ ...editSurat, isi: e.target.value })} /></div>
                            </>
                          )}
                        </div>
                        <div className="mt-3 flex gap-2">
                          <button className="btn text-sm" onClick={simpanEdit}>Simpan Perbaikan</button>
                          <button className="btn-ghost text-sm" onClick={() => setEditSurat(null)}>Batal</button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            ))}
          </Kartu>
        </div>
      </div>
      )}
      {rt && (
        <div className="no-print">
          <Kartu>
            <h2 className="mb-1 font-bold">✉️ Riwayat Surat Warga RT Anda</h2>
            <p className="mb-3 text-xs text-slate-500">Klik Preview untuk melihat suratnya. Status DIAJUKAN WARGA = menunggu diproses perangkat desa.</p>
            {!data && <Loading />}
            {data && (data.surat.length === 0 ? <p className="text-sm text-slate-500">Belum ada warga RT Anda yang membuat/mengajukan surat.</p> : (
              <ul className="divide-y divide-slate-100 text-sm">
                {data.surat.map((s: any) => (
                  <li key={s.id} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span><strong>{s.jenisSurat}</strong><span className="block text-slate-500">{s.nomorSurat ?? "belum bernomor"} · {s.pemohon ? `${s.pemohon.namaLengkap} (${s.pemohon.dusun} RT ${s.pemohon.rt}/RW ${s.pemohon.rw})` : "-"} · {tanggal(s.createdAt)}</span>
                      <span className="block text-slate-500">{s.perihal}</span></span>
                      <StatusBadge status={s.statusPengajuan} />
                    </div>
                    <button className="btn-ghost mt-2 !px-3 !py-1.5 text-xs" onClick={() => setPreview(s)}>Preview Surat</button>
                  </li>
                ))}
              </ul>
            ))}
          </Kartu>
        </div>
      )}
      {lampiranZoom && (
        <ModalGambarZoom src={lampiranZoom.src} judul={lampiranZoom.judul}
          keterangan="Lampiran verifikasi pengajuan warga — hanya perangkat desa, jangan disebar."
          onClose={() => setLampiranZoom(null)} />
      )}
    </ShellAdmin>
  );
}
