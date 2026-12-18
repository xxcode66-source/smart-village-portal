"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ShellAdmin, Kartu, Loading, ErrorBox, StatusBadge, api } from "@/components/ui";
import { rupiah, tanggal, TAHUN_PBB } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function Citizen360({ params }: { params: Promise<{ nik: string }> }) {
  const { nik } = use(params);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("biodata");

  useEffect(() => { api<any>(`/api/penduduk/${nik}`).then(setData).catch((e) => setError(e.message)); }, [nik]);
  if (error) return <ShellAdmin judul="Profil Warga 360°"><ErrorBox pesan={error} /></ShellAdmin>;
  if (!data) return <ShellAdmin judul="Profil Warga 360°"><Loading /></ShellAdmin>;
  const p = data.penduduk;
  const tabs = [["biodata", "Biodata & KK"], ["surat", "Histori Persuratan"], ["pbb", "Aset & PBB 2019–Sekarang"], ["bansos", "Bantuan Sosial"], ["log", "Log Perubahan"]];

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
                <ul className="divide-y divide-slate-100 text-sm">{data.anggotaKk.map((a: any) => <li key={a.nik} className="flex justify-between py-2"><Link href={`/admin/penduduk/${a.nik}`} className="font-medium text-teal-800">{a.namaLengkap}</Link><span className="text-slate-500">{a.hubunganKeluarga}</span></li>)}</ul>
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
