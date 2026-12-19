"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ShellAdmin, Kartu, Loading, ErrorBox, api } from "@/components/ui";
import { rupiah, tanggalWaktu } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function DashboardAdmin() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  useEffect(() => { api<any>("/api/admin/ringkasan").then(setData).catch((e) => setError(e.message)); }, []);

  if (error) return <ShellAdmin judul="Dashboard"><ErrorBox pesan={error} /></ShellAdmin>;
  if (!data) return <ShellAdmin judul="Dashboard"><Loading /></ShellAdmin>;

  const antrean = [
    ["🧾", "Setoran PBB menunggu verifikasi", data.setoranMenunggu, "/admin/pbb", "text-amber-600"],
    ["✉️", "Permohonan surat warga", data.suratMenunggu, "/admin/surat", "text-sky-700"],
    ["🛍️", "Produk UMKM menunggu persetujuan", data.produkPending, "/admin/konten", "text-violet-700"],
    ["📣", "Laporan warga baru", data.laporanBaru, "/admin/laporan", "text-rose-600"],
    ["📝", "Usulan perubahan data", data.pengajuanMenunggu, "/admin/pengajuan", "text-teal-700"],
  ] as const;
  const totalAntrean = antrean.reduce((a, x) => a + Number(x[2] ?? 0), 0);

  return (
    <ShellAdmin judul="Dashboard Perangkat Desa">
      <p className="mb-5 text-sm text-slate-600">
        Masuk sebagai <strong>{data.nama}</strong> ({data.role.replaceAll("_", " ")})
        {Object.keys(data.wilayah).length > 0 && <> — data terfilter wilayah: {Object.entries(data.wilayah).map(([k, v]) => `${k} ${v}`).join(", ")}</>}.
        {totalAntrean > 0
          ? <> Ada <strong className="text-amber-700">{totalAntrean} antrean</strong> menunggu ditindaklanjuti.</>
          : <> Semua antrean bersih. 🎉</>}
      </p>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kartu><p className="text-2xl" aria-hidden>👥</p><p className="mt-1 text-3xl font-extrabold text-teal-800">{data.totalPenduduk}</p><p className="text-sm text-slate-500">Penduduk aktif · {data.totalKk} KK (wilayah Anda)</p></Kartu>
        <Kartu delay={0.05}><p className="text-2xl" aria-hidden>🧾</p><p className="mt-1 text-3xl font-extrabold text-emerald-700">{data.persenPbbTahunIni}%</p><p className="text-sm text-slate-500">Realisasi PBB {data.tahunIni}</p></Kartu>
        <Kartu delay={0.1}><p className="text-2xl" aria-hidden>⚠️</p><p className="mt-1 text-2xl font-extrabold text-red-600">{rupiah(data.tunggakan)}</p><p className="text-sm text-slate-500">Total tunggakan PBB 2019–sekarang</p></Kartu>
        <Kartu delay={0.15}><p className="text-2xl" aria-hidden>🤝</p><p className="mt-1 text-3xl font-extrabold text-sky-700">{data.bansosAktif}</p><p className="text-sm text-slate-500">Penerima bansos aktif · {data.suratTotal} surat terbit</p></Kartu>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <h2 className="mb-1 font-bold">📥 Antrean Kerja</h2>
          <p className="mb-3 text-xs text-slate-500">Klik untuk langsung memproses. Setoran PBB dari RT harus diverifikasi desa sebelum jadi LUNAS.</p>
          <ul className="divide-y divide-slate-100">
            {antrean.map(([ikon, label, jumlah, href, warna]) => (
              <li key={label}>
                <Link href={href} className="flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-teal-50/70">
                  <span className="text-xl" aria-hidden>{ikon}</span>
                  <span className="flex-1 text-sm font-semibold text-slate-700">{label}</span>
                  <span className={`text-xl font-extrabold ${Number(jumlah) > 0 ? warna : "text-slate-300"}`}>{jumlah}</span>
                  <span className="text-teal-700">→</span>
                </Link>
              </li>
            ))}
          </ul>
          <h3 className="mt-5 mb-2 text-sm font-bold">Penduduk per Dusun</h3>
          <div className="flex flex-wrap gap-2">
            {data.perDusun.map((d: any) => (
              <span key={d.dusun} className="rounded-full bg-teal-50 px-3.5 py-1.5 text-sm text-teal-900 ring-1 ring-teal-100">{d.dusun}: <strong>{d.jumlah}</strong> jiwa</span>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-400">Konten publik: {data.beritaTotal} berita terbit · {data.produkTotal} produk UMKM tampil di marketplace.</p>
        </div>

        <Kartu>
          <h2 className="mb-3 font-bold">Aksi Cepat</h2>
          <div className="grid gap-2">
            <Link href="/admin/penduduk" className="btn-ghost justify-start">👥 Cari / Tambah Penduduk</Link>
            <Link href="/admin/pbb" className="btn-ghost justify-start">🧾 PBB &amp; Setoran RT</Link>
            <Link href="/admin/surat" className="btn-ghost justify-start">✉️ Buat Surat</Link>
            <Link href="/admin/konten" className="btn-ghost justify-start">📰 Berita, Galeri &amp; Toko</Link>
            <Link href="/dokumen-contoh" className="btn-ghost justify-start">📄 Contoh Dokumen</Link>
            {data.role === "SUPER_ADMIN" && <a href="/api/admin/backup" className="btn-amber justify-start">⬇ 1-Klik Backup Database (.sql)</a>}
          </div>
          {data.jadwalTerdekat?.length > 0 && (
            <>
              <h3 className="mt-5 mb-2 text-sm font-bold">Agenda Terdekat</h3>
              <ul className="space-y-2 text-xs text-slate-600">
                {data.jadwalTerdekat.map((j: any) => (
                  <li key={j.id}><strong className="text-slate-800">{j.judulKegiatan}</strong><br />{tanggalWaktu(j.tanggalMulai)} · {j.lokasi}</li>
                ))}
              </ul>
            </>
          )}
          {data.log.length > 0 && (
            <>
              <h3 className="mt-5 mb-2 text-sm font-bold">Audit Log Terakhir</h3>
              <ul className="space-y-1.5 text-xs text-slate-600">
                {data.log.map((l: any) => <li key={l.id}>{tanggalWaktu(l.createdAt)} — {l.aktor}: {l.aksi}</li>)}
              </ul>
            </>
          )}
        </Kartu>
      </div>

      <div className="card mt-6">
        <h2 className="mb-4 font-bold">Realisasi PBB per Tahun</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.perTahun}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="tahun" /><YAxis tickFormatter={(v: number) => `${v / 1000}rb`} />
              <Tooltip formatter={(v: number) => rupiah(v)} /><Legend />
              <Bar dataKey="target" name="Target" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="realisasi" name="Realisasi" fill="#0f766e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </ShellAdmin>
  );
}
