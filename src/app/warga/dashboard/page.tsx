"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ShellWarga, Kartu, Loading, ErrorBox, StatusBadge, api } from "@/components/ui";
import { rupiah, tanggal, TAHUN_PBB } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function DashboardWarga() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("profil");
  const [pesan, setPesan] = useState("");
  const [suratForm, setSuratForm] = useState({ jenisSurat: "Surat Keterangan Domisili", perihal: "", keperluan: "" });
  const [ubahForm, setUbahForm] = useState({ field: "pekerjaan", nilai: "", alasan: "" });

  async function muat() {
    try { setData(await api("/api/warga/saya")); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); }
  }
  useEffect(() => { muat(); }, []);

  async function ajukanSurat(e: React.FormEvent) {
    e.preventDefault(); setPesan("");
    try {
      await api("/api/surat", { method: "POST", body: JSON.stringify(suratForm) });
      setPesan("Permohonan surat terkirim. Pantau statusnya di tab Persuratan.");
      setSuratForm({ ...suratForm, perihal: "", keperluan: "" });
      muat();
    } catch (err) { setPesan(err instanceof Error ? err.message : "Gagal mengajukan."); }
  }

  async function ajukanPerubahan(e: React.FormEvent) {
    e.preventDefault(); setPesan("");
    try {
      await api("/api/pengajuan", { method: "POST", body: JSON.stringify({ perubahan: { [ubahForm.field]: ubahForm.nilai }, alasan: ubahForm.alasan }) });
      setPesan("Usulan pembaruan data terkirim, menunggu persetujuan perangkat desa.");
      setUbahForm({ ...ubahForm, nilai: "", alasan: "" });
      muat();
    } catch (err) { setPesan(err instanceof Error ? err.message : "Gagal mengajukan."); }
  }

  if (error) return <ShellWarga judul="Dashboard Warga"><ErrorBox pesan={error} /></ShellWarga>;
  if (!data) return <ShellWarga judul="Dashboard Warga"><Loading /></ShellWarga>;
  const p = data.penduduk;
  const totalTunggakan = data.kepemilikan.reduce((a: number, k: any) => a + k.sppt.tagihan.filter((t: any) => t.statusBayar === "BELUM_BAYAR").reduce((x: number, t: any) => x + t.nominalPajak, 0), 0);
  const tabs = [["profil", "Profil & KK"], ["bansos", "Bantuan Sosial"], ["pbb", "PBB Saya"], ["surat", "Persuratan"]];

  return (
    <ShellWarga judul={`Halo, ${p.namaLengkap}`}>
      {pesan && <p className="mb-4 rounded-xl bg-teal-50 p-3 text-sm text-teal-900">{pesan}</p>}
      <div className="no-print mb-5 flex gap-2 overflow-x-auto">
        {tabs.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${tab === id ? "bg-teal-700 text-white" : "bg-white text-slate-600 border border-slate-200"}`}>{label}</button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
          {tab === "profil" && (
            <div className="space-y-4">
              <Kartu>
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  {[["NIK", p.nik], ["No. KK", p.noKk], ["Tempat, Tanggal Lahir", `${p.tempatLahir}, ${tanggal(p.tanggalLahir)}`], ["Pekerjaan", p.pekerjaan], ["Alamat", p.alamatLengkap], ["Wilayah", `Dusun ${p.dusun} RT ${p.rt} RW ${p.rw}`]].map(([k, v]) => (
                    <div key={k}><dt className="text-slate-500">{k}</dt><dd className="font-semibold">{v}</dd></div>
                  ))}
                </dl>
              </Kartu>
              <Kartu>
                <h2 className="mb-3 font-bold">Anggota Keluarga (1 KK)</h2>
                <ul className="divide-y divide-slate-100 text-sm">
                  {data.anggotaKk.map((a: any) => <li key={a.nik} className="flex justify-between py-2"><span className="font-medium">{a.namaLengkap}</span><span className="text-slate-500">{a.hubunganKeluarga}</span></li>)}
                </ul>
              </Kartu>
              <Kartu>
                <h2 className="font-bold">Ajukan Pembaruan Data</h2>
                <form onSubmit={ajukanPerubahan} className="mt-3 grid gap-3 sm:grid-cols-3">
                  <select className="input" value={ubahForm.field} onChange={(e) => setUbahForm({ ...ubahForm, field: e.target.value })}>
                    <option value="pekerjaan">Pekerjaan</option><option value="pendidikan">Pendidikan</option>
                    <option value="statusPerkawinan">Status Perkawinan</option><option value="alamatLengkap">Alamat</option>
                  </select>
                  <input className="input" placeholder="Nilai baru" value={ubahForm.nilai} onChange={(e) => setUbahForm({ ...ubahForm, nilai: e.target.value })} required />
                  <input className="input" placeholder="Alasan" value={ubahForm.alasan} onChange={(e) => setUbahForm({ ...ubahForm, alasan: e.target.value })} required />
                  <button className="btn sm:col-span-3">Kirim Usulan</button>
                </form>
                {data.pengajuan.length > 0 && <ul className="mt-4 space-y-2 text-sm">{data.pengajuan.map((x: any) => <li key={x.id} className="flex justify-between"><span>{x.alasan}</span><StatusBadge status={x.status} /></li>)}</ul>}
              </Kartu>
            </div>
          )}
          {tab === "bansos" && (
            <div className="grid gap-4 sm:grid-cols-2">
              {data.bansos.length === 0 && <Kartu><p className="text-sm text-slate-500">Tidak ada bantuan sosial tercatat atas nama Anda.</p></Kartu>}
              {data.bansos.map((b: any, i: number) => (
                <Kartu key={b.id} delay={i * 0.06}>
                  <span className="badge bg-teal-100 text-teal-800">{b.jenisBantuan.replaceAll("_", "-")}</span>
                  <p className="mt-2 text-sm">Nomor kartu: <strong>{b.nomorKartu ?? "-"}</strong></p>
                  <p className="text-sm text-slate-500">Sejak {b.tahunMulai} · {b.statusAktif ? "Aktif" : "Nonaktif"}</p>
                </Kartu>
              ))}
            </div>
          )}
          {tab === "pbb" && (
            <div className="space-y-4">
              <Kartu><p className="text-sm">Total tunggakan PBB Anda: <strong className={totalTunggakan ? "text-red-600" : "text-emerald-700"}>{rupiah(totalTunggakan)}</strong></p></Kartu>
              {data.kepemilikan.map((k: any) => (
                <Kartu key={k.id}>
                  <h3 className="font-bold">NOP {k.sppt.nop}</h3>
                  <p className="text-sm text-slate-500">Nama di SPPT: {k.sppt.namaWpSppt} · {k.sppt.alamatObjek} · Bumi {k.sppt.luasBumi} m², Bangunan {k.sppt.luasBangunan} m²</p>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-center text-xs">
                      <thead><tr>{TAHUN_PBB.map((t) => <th key={t} className="border-b p-1.5">{t}</th>)}</tr></thead>
                      <tbody><tr>{TAHUN_PBB.map((t) => {
                        const tag = k.sppt.tagihan.find((x: any) => x.tahun === t);
                        return <td key={t} className={`border-b p-1.5 font-semibold ${tag?.statusBayar === "LUNAS" ? "text-emerald-700" : "bg-red-50 text-red-600"}`}>{tag ? (tag.statusBayar === "LUNAS" ? "Lunas" : rupiah(tag.nominalPajak)) : "-"}</td>;
                      })}</tr></tbody>
                    </table>
                  </div>
                </Kartu>
              ))}
              {data.kepemilikan.length === 0 && <Kartu><p className="text-sm text-slate-500">Belum ada objek PBB tertaut ke NIK Anda. Hubungi perangkat desa bila Anda punya SPPT.</p></Kartu>}
            </div>
          )}
          {tab === "surat" && (
            <div className="space-y-4">
              <Kartu>
                <h2 className="font-bold">Ajukan Permohonan Surat</h2>
                <form onSubmit={ajukanSurat} className="mt-3 grid gap-3">
                  <select className="input" value={suratForm.jenisSurat} onChange={(e) => setSuratForm({ ...suratForm, jenisSurat: e.target.value })}>
                    {["Surat Keterangan Domisili", "Surat Keterangan Usaha", "SKTM", "Surat Keterangan Kelahiran", "Surat Keterangan Kematian", "Surat Pengantar Nikah", "Lainnya"].map((j) => <option key={j}>{j}</option>)}
                  </select>
                  <input className="input" placeholder="Perihal" value={suratForm.perihal} onChange={(e) => setSuratForm({ ...suratForm, perihal: e.target.value })} required />
                  <input className="input" placeholder="Keperluan" value={suratForm.keperluan} onChange={(e) => setSuratForm({ ...suratForm, keperluan: e.target.value })} />
                  <button className="btn">Kirim Permohonan</button>
                </form>
              </Kartu>
              <Kartu>
                <h2 className="mb-3 font-bold">Riwayat Surat Saya</h2>
                {data.surat.length === 0 ? <p className="text-sm text-slate-500">Belum ada surat.</p> : (
                  <ul className="divide-y divide-slate-100 text-sm">
                    {data.surat.map((s: any) => <li key={s.id} className="flex items-center justify-between gap-3 py-2.5"><span><strong>{s.jenisSurat}</strong><span className="block text-slate-500">{s.nomorSurat ?? "Nomor terbit setelah diproses"} · {tanggal(s.createdAt)}</span></span><StatusBadge status={s.statusPengajuan} /></li>)}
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
