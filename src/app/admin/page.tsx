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

  return (
    <ShellAdmin judul="Dashboard Perangkat Desa">
      <p className="mb-5 text-sm text-slate-600">Masuk sebagai <strong>{data.nama}</strong> ({data.role.replaceAll("_", " ")})
        {Object.keys(data.wilayah).length > 0 && <> — data terfilter wilayah: {Object.entries(data.wilayah).map(([k, v]) => `${k} ${v}`).join(", ")}</>}.
      </p>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kartu><p className="text-3xl font-extrabold text-teal-800">{data.totalPenduduk}</p><p className="text-sm text-slate-500">Penduduk aktif (wilayah Anda)</p></Kartu>
        <Kartu delay={0.05}><p className="text-3xl font-extrabold text-sky-700">{data.suratMenunggu}</p><p className="text-sm text-slate-500">Permohonan surat warga</p><Link href="/admin/surat" className="text-sm font-semibold text-teal-700">Proses →</Link></Kartu>
        <Kartu delay={0.1}><p className="text-3xl font-extrabold text-amber-600">{data.pengajuanMenunggu}</p><p className="text-sm text-slate-500">Usulan perubahan data</p><Link href="/admin/pengajuan" className="text-sm font-semibold text-teal-700">Tinjau →</Link></Kartu>
        <Kartu delay={0.15}><p className="text-2xl font-extrabold text-red-600">{rupiah(data.tunggakan)}</p><p className="text-sm text-slate-500">Total tunggakan PBB 2019–sekarang</p></Kartu>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-2">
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
        <Kartu>
          <h2 className="mb-3 font-bold">Aksi Cepat</h2>
          <div className="grid gap-2">
            <Link href="/admin/penduduk" className="btn-ghost justify-start">Cari Penduduk / Citizen 360°</Link>
            <Link href="/admin/pbb" className="btn-ghost justify-start">Cari & Catat PBB</Link>
            <Link href="/admin/surat" className="btn-ghost justify-start">Buat Surat</Link>
            {data.role === "SUPER_ADMIN" && <a href="/api/admin/backup" className="btn-amber justify-start">1-Klik Backup Database (.sql)</a>}
          </div>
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
    </ShellAdmin>
  );
}
