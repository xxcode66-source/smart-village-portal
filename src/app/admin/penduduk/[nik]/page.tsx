"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ShellAdmin, Kartu, Loading, ErrorBox, StatusBadge, PesanSukses, api } from "@/components/ui";
import { rupiah, tanggal, TAHUN_PBB } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function Citizen360({ params }: { params: Promise<{ nik: string }> }) {
  const { nik } = use(params);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("biodata");
  const [pesan, setPesan] = useState("");
  const [formStatus, setFormStatus] = useState({ aksi: "PINDAH", tanggal: new Date().toISOString().slice(0, 10), tujuan: "", keterangan: "" });

  async function muat() { try { setData(await api<any>(`/api/penduduk/${nik}`)); } catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); } }
  useEffect(() => { muat(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [nik]);

  async function tandaiStatus(e: React.FormEvent) {
    e.preventDefault(); setPesan("");
    const label = formStatus.aksi === "PINDAH" ? "PINDAH" : formStatus.aksi === "MENINGGAL" ? "MENINGGAL" : "AKTIF KEMBALI";
    if (!window.confirm(`Tandai ${data?.penduduk?.namaLengkap} sebagai ${label}? Data tidak dihapus, histori tercatat permanen.`)) return;
    try {
      await api(`/api/penduduk/${nik}`, { method: "PATCH", body: JSON.stringify(formStatus) });
      setPesan(`Status tersimpan: ${label}. Histori tercatat di tab Histori Pindah/Meninggal.`);
      setFormStatus({ ...formStatus, tujuan: "", keterangan: "" });
      muat();
    } catch (err) { setPesan(err instanceof Error ? err.message : "Gagal menyimpan status."); }
  }
  if (error) return <ShellAdmin judul="Profil Warga 360°"><ErrorBox pesan={error} /></ShellAdmin>;
  if (!data) return <ShellAdmin judul="Profil Warga 360°"><Loading /></ShellAdmin>;
  const p = data.penduduk;
  const tabs = [["biodata", "Biodata & KK"], ["histori", "🚚 Histori Pindah/Meninggal"], ["surat", "Histori Persuratan"], ["pbb", "Aset & PBB 2019–Sekarang"], ["bansos", "Bantuan Sosial"], ["log", "Log Perubahan"]];

  return (
    <ShellAdmin judul={`${p.namaLengkap} — Citizen 360°`}>
      <p className="mb-4 text-sm text-slate-600">NIK <span className="font-mono font-semibold">{p.nik}</span> · Dusun {p.dusun} RT {p.rt}/RW {p.rw} · <Link href="/admin/penduduk" className="font-semibold text-teal-700">← kembali</Link>
        <button className="ml-3 font-semibold text-amber-700 underline" onClick={async () => {
          const pw = window.prompt("Password baru akun warga ini (min. 6 karakter). Hanya Super Admin:");
          if (!pw) return;
          try { await api("/api/admin/reset-warga", { method: "POST", body: JSON.stringify({ nik: p.nik, passwordBaru: pw }) }); window.alert("Password warga berhasil direset."); }
          catch (e) { window.alert(e instanceof Error ? e.message : "Gagal reset."); }
        }}>Reset password warga</button>
      </p>
      <PesanSukses pesan={pesan} />
      {p.statusPenduduk === "PINDAH" && (
        <p className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          🚚 <strong>Sudah pindah</strong>{p.tanggalStatus ? <> sejak {tanggal(p.tanggalStatus)}</> : null}
          {p.tujuanPindah ? <> ke <strong>{p.tujuanPindah}</strong></> : <> (tujuan belum dicatat)</>}.
          Asalnya {p.dusun} RT {p.rt}/RW {p.rw}, Desa Kasomalang Kulon — histori tetap tersimpan di sini.
          {p.keteranganStatus ? <span className="block mt-1">{p.keteranganStatus}</span> : null}
        </p>
      )}
      {p.statusPenduduk === "MENINGGAL" && (
        <p className="mb-4 rounded-2xl border border-slate-300 bg-slate-100 p-4 text-sm text-slate-800">
          🕊️ <strong>Meninggal dunia</strong>{p.tanggalStatus ? <> pada {tanggal(p.tanggalStatus)}</> : null}.
          Histori pernah terdaftar di Desa Kasomalang Kulon tetap tersimpan.
          {p.keteranganStatus ? <span className="block mt-1">{p.keteranganStatus}</span> : null}
        </p>
      )}
      <div className="mb-5 flex gap-2 overflow-x-auto">
        {tabs.map(([id, label]) => <button key={id} onClick={() => setTab(id)} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${tab === id ? "bg-teal-700 text-white" : "border border-slate-200 bg-white text-slate-600"}`}>{label}</button>)}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {tab === "biodata" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <Kartu><dl className="grid gap-3 text-sm sm:grid-cols-2">
                {[["No. KK", p.noKk], ["Tempat, Tanggal Lahir", `${p.tempatLahir}, ${tanggal(p.tanggalLahir)}`], ["Jenis Kelamin", p.jenisKelamin], ["Agama", p.agama], ["Pendidikan", p.pendidikan], ["Pekerjaan", p.pekerjaan], ["Status Perkawinan", p.statusPerkawinan], ["Hubungan Keluarga", p.hubunganKeluarga], ["Nama Ayah", p.namaAyah], ["Nama Ibu", p.namaIbu], ["Alamat", p.alamatLengkap]].map(([k, v]) => <div key={k}><dt className="text-slate-500">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
              </dl></Kartu>
              <Kartu><h2 className="mb-3 font-bold">Anggota KK</h2>
                <ul className="divide-y divide-slate-100 text-sm">{data.anggotaKk.map((a: any) => <li key={a.nik} className="flex items-center justify-between gap-2 py-2"><span><Link href={`/admin/penduduk/${a.nik}`} className="font-medium text-teal-800 hover:underline">{a.namaLengkap}</Link><span className="block font-mono text-xs text-slate-500">NIK {a.nik}</span></span><span className="flex items-center gap-1.5"><span className="text-slate-500">{a.hubunganKeluarga}</span>{a.statusPenduduk !== "AKTIF" && <StatusBadge status={a.statusPenduduk} />}</span></li>)}</ul>
              </Kartu>
            </div>
          )}
          {tab === "histori" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <Kartu>
                <h2 className="font-extrabold text-emerald-950">Tandai Status Penduduk</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Klik <strong>Pindah</strong> bila warga pindah dari Kasomalang Kulon (tujuan boleh dikosongkan bila belum tahu),
                  <strong> Meninggal</strong> bila meninggal dunia. Data <strong>tidak dihapus</strong> — histori pernah tinggal di desa ini tetap ada.
                  Salah catat? Pilih <strong>Aktif Kembali</strong>.
                </p>
                <form onSubmit={tandaiStatus} className="mt-4 grid gap-3">
                  <div className="grid grid-cols-3 gap-2">
                    {([["PINDAH", "🚚 Pindah"], ["MENINGGAL", "🕊️ Meninggal"], ["AKTIF_KEMBALI", "✅ Aktif Kembali"]] as const).map(([nilai, label]) => (
                      <button key={nilai} type="button" onClick={() => setFormStatus({ ...formStatus, aksi: nilai })}
                        className={`rounded-xl px-2 py-2.5 text-sm font-bold transition active:scale-95 ${formStatus.aksi === nilai ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-600 hover:bg-teal-50"}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                  <div><label className="label">Tanggal Kejadian</label>
                    <input className="input" type="date" required value={formStatus.tanggal} onChange={(e) => setFormStatus({ ...formStatus, tanggal: e.target.value })} /></div>
                  {formStatus.aksi === "PINDAH" && (
                    <div><label className="label">Pindah ke Mana? (opsional)</label>
                      <input className="input" placeholder="mis. Desa/Kecamatan/Kota tujuan, atau kosongkan bila belum tahu" value={formStatus.tujuan} onChange={(e) => setFormStatus({ ...formStatus, tujuan: e.target.value })} /></div>
                  )}
                  <div><label className="label">Keterangan (opsional)</label>
                    <textarea className="input" rows={3} placeholder={formStatus.aksi === "PINDAH" ? "mis. Pindah mengikuti pekerjaan / ikut keluarga" : formStatus.aksi === "MENINGGAL" ? "mis. Meninggal di rumah / RS, dimakamkan di TPU desa" : "mis. Koreksi: ternyata masih tinggal di desa"}
                      value={formStatus.keterangan} onChange={(e) => setFormStatus({ ...formStatus, keterangan: e.target.value })} /></div>
                  <button className="btn">Simpan Tanda &amp; Histori</button>
                  <p className="text-xs text-slate-400">Status saat ini: <strong>{p.statusPenduduk}</strong>. Hanya Super Admin/Kadus/RW/RT wilayahnya yang bisa menandai.</p>
                </form>
              </Kartu>
              <Kartu>
                <h2 className="mb-3 font-extrabold text-emerald-950">Histori {p.namaLengkap}</h2>
                {(data.riwayat ?? []).length === 0 ? (
                  <p className="text-sm text-slate-500">Belum ada histori pindah/meninggal. Warga ini tercatat aktif di {p.dusun} RT {p.rt}/RW {p.rw}, Desa Kasomalang Kulon.</p>
                ) : (
                  <ol className="relative space-y-4 border-l-2 border-teal-100 pl-5 text-sm">
                    {data.riwayat.map((r: any) => (
                      <li key={r.id} className="relative">
                        <span aria-hidden className="absolute -left-[27px] flex h-6 w-6 items-center justify-center rounded-full bg-white text-sm ring-2 ring-teal-100">
                          {r.jenis === "PINDAH" ? "🚚" : r.jenis === "MENINGGAL" ? "🕊️" : "✅"}
                        </span>
                        <p className="font-bold text-emerald-950">
                          {r.jenis === "PINDAH" ? `Pindah dari Kasomalang Kulon${r.tujuan ? ` ke ${r.tujuan}` : ""}` : r.jenis === "MENINGGAL" ? "Meninggal dunia" : "Aktif kembali di Kasomalang Kulon"}
                        </p>
                        <p className="text-slate-500">{tanggal(r.tanggal)} · dicatat oleh {r.dicatatOleh}</p>
                        {r.keterangan && <p className="mt-0.5 text-slate-600">{r.keterangan}</p>}
                      </li>
                    ))}
                    <li className="relative">
                      <span aria-hidden className="absolute -left-[27px] flex h-6 w-6 items-center justify-center rounded-full bg-white text-sm ring-2 ring-teal-100">🏠</span>
                      <p className="font-bold text-emerald-950">Terdaftar di Desa Kasomalang Kulon</p>
                      <p className="text-slate-500">{p.dusun} RT {p.rt}/RW {p.rw} · {p.alamatLengkap}</p>
                    </li>
                  </ol>
                )}
              </Kartu>
            </div>
          )}
          {tab === "surat" && <Kartu>
            {data.surat.length === 0 ? <p className="text-sm text-slate-500">Belum ada surat atas NIK ini.</p> : <ul className="divide-y divide-slate-100 text-sm">{data.surat.map((s: any) => <li key={s.id} className="flex justify-between py-2.5"><span><strong>{s.jenisSurat}</strong><span className="block text-slate-500">{s.nomorSurat ?? "belum bernomor"} · {tanggal(s.createdAt)} · {s.perihal}</span></span><StatusBadge status={s.statusPengajuan} /></li>)}</ul>}
          </Kartu>}
          {tab === "pbb" && <div className="space-y-4">
            {data.kepemilikan.length === 0 && <Kartu><p className="text-sm text-slate-500">Tidak ada NOP tertaut ke NIK ini.</p></Kartu>}
            {data.kepemilikan.map((k: any) => {
              const tunggakan = k.sppt.tagihan.filter((t: any) => t.statusBayar === "BELUM_BAYAR");
              return <Kartu key={k.id}>
                <h3 className="font-bold">NOP {k.sppt.nop} <span className="badge bg-slate-100 text-slate-600">{k.statusKepemilikan.replaceAll("_", " ")}</span></h3>
                <p className="text-sm text-slate-500">Nama WP di SPPT: <strong>{k.sppt.namaWpSppt}</strong> · {k.sppt.alamatObjek}</p>
                {tunggakan.length > 0 && <p className="mt-1 text-sm font-semibold text-red-600">Tunggakan: {tunggakan.map((t: any) => t.tahun).join(", ")} = {rupiah(tunggakan.reduce((a: number, t: any) => a + t.nominalPajak, 0))}</p>}
                <div className="mt-3 overflow-x-auto"><table className="w-full text-center text-xs">
                  <thead><tr>{TAHUN_PBB.map((t) => <th key={t} className="border-b p-1.5">{t}</th>)}</tr></thead>
                  <tbody><tr>{TAHUN_PBB.map((t) => { const tag = k.sppt.tagihan.find((x: any) => x.tahun === t); return <td key={t} className={`border-b p-1.5 font-semibold ${tag?.statusBayar === "LUNAS" ? "text-emerald-700" : "bg-red-50 text-red-600"}`}>{tag ? (tag.statusBayar === "LUNAS" ? "Lunas" : rupiah(tag.nominalPajak)) : "-"}</td>; })}</tr></tbody>
                </table></div>
              </Kartu>;
            })}
          </div>}
          {tab === "bansos" && <div className="grid gap-4 sm:grid-cols-2">
            {data.bansos.length === 0 && <Kartu><p className="text-sm text-slate-500">Tidak ada bansos tercatat.</p></Kartu>}
            {data.bansos.map((b: any) => <Kartu key={b.id}><span className="badge bg-teal-100 text-teal-800">{b.jenisBantuan.replaceAll("_", "-")}</span><p className="mt-2 text-sm">Kartu: <strong>{b.nomorKartu ?? "-"}</strong> · sejak {b.tahunMulai} · {b.statusAktif ? "Aktif" : "Nonaktif"}</p></Kartu>)}
          </div>}
          {tab === "log" && <Kartu>
            {data.pengajuan.length === 0 ? <p className="text-sm text-slate-500">Belum ada usulan perubahan data.</p> : <ul className="divide-y divide-slate-100 text-sm">{data.pengajuan.map((x: any) => <li key={x.id} className="flex justify-between py-2.5"><span>{tanggal(x.createdAt)} — {x.alasan}<span className="block text-slate-500">{JSON.stringify(x.dataPerubahanJson)}</span></span><StatusBadge status={x.status} /></li>)}</ul>}
          </Kartu>}
        </motion.div>
      </AnimatePresence>
    </ShellAdmin>
  );
}
