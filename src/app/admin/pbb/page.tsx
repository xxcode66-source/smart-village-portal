"use client";
import { useEffect, useState } from "react";
import { ShellAdmin, Kartu, Loading, ErrorBox, api } from "@/components/ui";
import { rupiah, tanggal, TAHUN_PBB, NAMA_DESA } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function PbbPage() {
  const [q, setQ] = useState("");
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [tandaTerima, setTandaTerima] = useState<any>(null);

  async function muat(query = "") {
    try { setData(await api(`/api/pbb?q=${encodeURIComponent(query)}`)); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); }
  }
  useEffect(() => { muat(); }, []);

  async function bayar(sppt: any, tagihan: any) {
    setPesan("");
    try {
      await api("/api/pbb/bayar", { method: "POST", body: JSON.stringify({ nop: sppt.nop, tahun: tagihan.tahun }) });
      setPesan(`Pelunasan NOP ${sppt.nop} tahun ${tagihan.tahun} tercatat.`);
      setTandaTerima({ sppt, tagihan });
      muat(q);
    } catch (e) { setPesan(e instanceof Error ? e.message : "Gagal mencatat."); }
  }

  return (
    <ShellAdmin judul="PBB — Multi-SPPT & Tracking Lintas Tahun">
      <form onSubmit={(e) => { e.preventDefault(); muat(q); }} className="no-print mb-4 flex gap-2">
        <input className="input" placeholder="Cari NIK pemilik / nama pemilik / nama WP di SPPT / NOP…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn shrink-0">Cari</button>
      </form>
      {pesan && <p className="no-print mb-4 rounded-xl bg-teal-50 p-3 text-sm text-teal-900">{pesan}</p>}
      {error && <ErrorBox pesan={error} />}
      {!data && !error && <Loading />}

      {tandaTerima && (
        <div className="card print-area mb-6 border-2 !border-teal-700">
          <h2 className="text-center font-extrabold">TANDA TERIMA PEMBAYARAN PBB</h2>
          <p className="text-center text-sm text-slate-500">Pemerintah {NAMA_DESA}</p>
          <dl className="mx-auto mt-4 max-w-md space-y-1 text-sm">
            <div className="flex justify-between"><dt>NOP</dt><dd className="font-mono font-semibold">{tandaTerima.sppt.nop}</dd></div>
            <div className="flex justify-between"><dt>Nama WP di SPPT</dt><dd className="font-semibold">{tandaTerima.sppt.namaWpSppt}</dd></div>
            <div className="flex justify-between"><dt>Tahun Pajak</dt><dd className="font-semibold">{tandaTerima.tagihan.tahun}</dd></div>
            <div className="flex justify-between"><dt>Nominal</dt><dd className="font-semibold">{rupiah(tandaTerima.tagihan.nominalPajak)}</dd></div>
            <div className="flex justify-between"><dt>Tanggal</dt><dd className="font-semibold">{tanggal(new Date())}</dd></div>
          </dl>
          <div className="no-print mt-4 flex justify-center gap-2">
            <button className="btn" onClick={() => window.print()}>Cetak Tanda Terima</button>
            <button className="btn-ghost" onClick={() => setTandaTerima(null)}>Tutup</button>
          </div>
        </div>
      )}

      <div className="no-print space-y-4">
        {data?.sppt.map((s: any) => {
          const tunggakan = s.tagihan.filter((t: any) => t.statusBayar === "BELUM_BAYAR");
          return (
            <Kartu key={s.nop}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold">NOP {s.nop}</h3>
                  <p className="text-sm text-slate-500">WP di SPPT: <strong>{s.namaWpSppt}</strong> · Pemilik aktual: {s.kepemilikan.map((k: any) => `${k.penduduk.namaLengkap} (${k.penduduk.nik})`).join(", ") || "belum tertaut"}</p>
                  <p className="text-sm text-slate-500">{s.alamatObjek} · {s.dusun} RT {s.rt}/RW {s.rw} · Bumi {s.luasBumi} m², Bangunan {s.luasBangunan} m²</p>
                </div>
                {tunggakan.length > 0
                  ? <span className="badge bg-red-100 text-red-700">Tunggakan {rupiah(tunggakan.reduce((a: number, t: any) => a + t.nominalPajak, 0))}</span>
                  : <span className="badge bg-emerald-100 text-emerald-800">Lunas semua tahun</span>}
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-center text-xs">
                  <thead><tr>{TAHUN_PBB.map((t) => <th key={t} className="border-b p-1.5">{t}</th>)}</tr></thead>
                  <tbody><tr>{TAHUN_PBB.map((t) => {
                    const tag = s.tagihan.find((x: any) => x.tahun === t);
                    if (!tag) return <td key={t} className="border-b p-1.5 text-slate-400">-</td>;
                    return <td key={t} className={`border-b p-1.5 ${tag.statusBayar === "LUNAS" ? "font-semibold text-emerald-700" : "bg-red-50"}`}>
                      {tag.statusBayar === "LUNAS" ? "Lunas" : <button onClick={() => bayar(s, tag)} className="font-semibold text-red-600 underline" title="Catat pelunasan">{rupiah(tag.nominalPajak)}</button>}
                    </td>;
                  })}</tr></tbody>
                </table>
              </div>
              <p className="mt-2 text-xs text-slate-400">Klik nominal merah untuk mencatat pelunasan tahun tersebut.</p>
            </Kartu>
          );
        })}
        {data && data.sppt.length === 0 && <Kartu><p className="text-sm text-slate-500">Tidak ada SPPT cocok di wilayah akses Anda.</p></Kartu>}
      </div>
    </ShellAdmin>
  );
}
