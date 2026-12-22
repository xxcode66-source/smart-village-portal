"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ShellAdmin, Kartu, Loading, ErrorBox, StatusBadge, api } from "@/components/ui";
import { rupiah, tanggal, tanggalWaktu } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */

function Kpi({ ikon, nilai, label, sub, warna, href }: any) {
  const isi = (
    <>
      <p className="text-2xl" aria-hidden>{ikon}</p>
      <p className={`mt-1 text-[26px] leading-tight font-extrabold ${warna}`}>{nilai}</p>
      <p className="text-sm font-semibold text-slate-700">{label}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </>
  );
  return href
    ? <Link href={href} className="card block transition hover:ring-2 hover:ring-teal-500">{isi}</Link>
    : <div className="card">{isi}</div>;
}

function DaftarBar({ judul, ikon, data, kosong }: any) {
  const maks = Math.max(1, ...(data ?? []).map((d: any) => d.jumlah));
  return (
    <Kartu>
      <h2 className="mb-3 font-bold">{ikon} {judul}</h2>
      {!data?.length && <p className="text-sm text-slate-500">{kosong}</p>}
      <ul className="space-y-2.5">
        {(data ?? []).map((d: any) => (
          <li key={d.label}>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="min-w-0 truncate font-medium text-slate-700">{d.label}</span>
              <strong className="shrink-0 text-teal-800">{d.jumlah}</strong>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-gradient-to-r from-teal-600 to-emerald-500" style={{ width: `${Math.round((d.jumlah / maks) * 100)}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Kartu>
  );
}

export default function DashboardAdmin() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  useEffect(() => { api<any>("/api/admin/ringkasan").then(setData).catch((e) => setError(e.message)); }, []);

  if (error) return <ShellAdmin judul="Dashboard"><ErrorBox pesan={error} /></ShellAdmin>;
  if (!data) return <ShellAdmin judul="Dashboard"><Loading /></ShellAdmin>;

  const rt = data.role === "RT";
  // Petugas wilayah (KADUS/RW/RT) tampil di shell HP Android satu kolom.
  const wilayah = ["KADUS", "RW", "RT"].includes(data.role);
  const labelWilayah = data.role === "KADUS" ? "Dusun" : data.role;
  const antrean = [
    ["🪪", wilayah ? "Pendaftaran warga menunggu acc" : "Pendaftaran warga menunggu acc", data.pendaftaranMenunggu ?? 0, "/admin/pendaftaran", "text-teal-700"],
    ...(!wilayah || data.role === "KADES" ? [["🔑", "Permintaan lupa password", data.resetMenunggu ?? 0, "/admin/pendaftaran", "text-violet-700"] as const] : []),
    ...(rt ? [] : [["🛵", "Driver ojek menunggu acc", data.driverMenunggu ?? 0, "/admin/ojek", "text-orange-600"] as const]),
    ...(rt ? [] : [["🧾", "Order ojek berjalan", data.orderOjekBerjalan ?? 0, "/admin/ojek", "text-sky-700"] as const]),
    ["🧾", wilayah ? "Setoran PBB masyarakat menunggu" : "Setoran PBB menunggu verifikasi", data.setoranMenunggu, "/admin/pbb", "text-amber-600"],
    ["✉️", rt ? "Surat warga diajukan (diproses desa)" : "Permohonan surat warga", data.suratMenunggu, "/admin/surat", "text-sky-700"],
    ...(rt ? [] : [["🛍️", "Produk UMKM menunggu persetujuan", data.produkPending, "/admin/konten", "text-violet-700"] as const]),
    ["📣", wilayah ? "Laporan masyarakat baru" : "Laporan warga baru", data.laporanBaru, "/admin/laporan", "text-rose-600"],
    ["📝", "Usulan perubahan data", data.pengajuanMenunggu, "/admin/pengajuan", "text-teal-700"],
    ["🔗", "SPPT belum tertaut NIK", data.spptBelumTertaut, "/admin/pbb", "text-red-600"],
  ] as const;
  const totalAntrean = antrean.reduce((a, x) => a + Number(x[2] ?? 0), 0);
  const wilayahTeks = Object.entries(data.wilayah).map(([k, v]) => `${k} ${v}`).join(", ");

  return (
    <ShellAdmin judul={wilayah ? `Beranda ${labelWilayah}` : "Dashboard Perangkat Desa"}>
      {/* Sapaan + ringkasan wilayah */}
      <div className="mb-5 overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-teal-900 to-teal-700 p-5 text-white shadow-sm sm:p-6">
        <p className="text-lg font-extrabold sm:text-xl">Halo, {data.nama} 👋</p>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-emerald-100">
          Masuk sebagai <strong>{data.role.replaceAll("_", " ")}</strong>
          {wilayahTeks && <> — semua angka di bawah khusus wilayah Anda: <strong>{wilayahTeks}</strong></>}.
          {rt && <> Backend RT hanya untuk masyarakat Anda: penduduk, riwayat surat, PBB, pengajuan &amp; laporan.</>}
          {wilayah && !rt && <> Semua menu ada di navigasi bawah seperti aplikasi HP.</>}
        </p>
        <p className="mt-3 inline-flex rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-semibold ring-1 ring-white/25">
          {totalAntrean > 0 ? `📥 ${totalAntrean} antrean menunggu ditindaklanjuti` : "🎉 Semua antrean bersih"}
        </p>
      </div>

      {/* KPI utama */}
      <div className={`grid grid-cols-2 gap-3 ${wilayah ? "" : "lg:grid-cols-4 lg:gap-4"}`}>
        <Kpi ikon="👥" nilai={data.totalPenduduk} label={wilayah ? `Penduduk ${labelWilayah} saya` : "Penduduk aktif"}
          sub={`${data.totalKk} KK · ♂ ${data.laki} · ♀ ${data.perempuan}`} warna="text-teal-800" href="/admin/penduduk" />
        <Kpi ikon="🧾" nilai={`${data.persenPbbTahunIni}%`} label={`Realisasi PBB ${data.tahunIni}`}
          sub={`${rupiah(data.realisasiTahunIni)} dari ${rupiah(data.targetTahunIni)}`} warna="text-emerald-700" href="/admin/pbb" />
        <Kpi ikon="⚠️" nilai={rupiah(data.tunggakan)} label="Total tunggakan PBB"
          sub={`${data.spptTotal} SPPT · ${data.spptTertaut} tertaut NIK`} warna="text-red-600" href="/admin/pbb" />
        <Kpi ikon="✉️" nilai={data.suratBulanIni} label="Surat bulan ini"
          sub={`${data.suratTotal} total riwayat surat · ${data.bansosAktif} penerima bansos aktif`} warna="text-sky-700" href="/admin/surat" />
      </div>

      <div className={`mt-5 grid gap-4 ${wilayah ? "" : "lg:grid-cols-3"}`}>
        {/* Antrean kerja */}
        <div className={`card ${wilayah ? "" : "lg:col-span-2"}`}>
          <h2 className="mb-1 font-bold">📥 Antrean Kerja</h2>
          <p className="mb-3 text-xs text-slate-500">Klik untuk langsung memproses.{!wilayah && " Setoran PBB dari RT harus diverifikasi desa sebelum jadi LUNAS."}</p>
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
          <h3 className="mt-5 mb-2 text-sm font-bold">{wilayah ? "Penduduk per RT/RW" : "Penduduk per Dusun"}</h3>
          <div className="flex flex-wrap gap-2">
            {(wilayah ? data.perRt : data.perDusun.map((d: any) => ({ label: d.dusun, jumlah: d.jumlah }))).map((d: any) => (
              <span key={d.label} className="rounded-full bg-teal-50 px-3.5 py-1.5 text-sm text-teal-900 ring-1 ring-teal-100">{d.label}: <strong>{d.jumlah}</strong> jiwa</span>
            ))}
          </div>
          {!wilayah && <p className="mt-3 text-xs text-slate-400">Konten publik: {data.beritaTotal} berita terbit · {data.produkTotal} produk UMKM tampil di marketplace.</p>}
        </div>

        {/* Aksi cepat sesuai role */}
        <Kartu>
          <h2 className="mb-3 font-bold">⚡ Aksi Cepat</h2>
          {wilayah ? (
            <div className="grid grid-cols-3 gap-2">
              {([
                ["/admin/penduduk", "Warga", "👥", "bg-teal-50"],
                ["/admin/pbb", "PBB", "🧾", "bg-amber-50"],
                ["/admin/surat", rt ? "Riwayat Surat" : "Surat", "✉️", "bg-sky-50"],
                ["/admin/pendaftaran", "Pendaftaran", "🪪", "bg-teal-50"],
                ["/admin/pengajuan", "Pengajuan", "📝", "bg-violet-50"],
                ["/admin/laporan", "Laporan", "📣", "bg-rose-50"],
                ["/admin/bansos", "Bansos", "🤝", "bg-emerald-50"],
                ...(rt ? [] : ([
                  ["/admin/ojek", "Ojek", "🛵", "bg-amber-50"],
                  ["/admin/konten", "Konten", "📰", "bg-emerald-50"],
                  ["/admin/struktur", "Struktur", "🏛️", "bg-sky-50"],
                  ["/admin/jadwal", "Jadwal", "🗓️", "bg-orange-50"],
                  ["/admin/arsip", "E-Arsip", "🗄️", "bg-slate-100"],
                ] as const)),
              ] as const).map(([href, label, ikon, warna]) => (
                <Link key={href} href={href}
                  className="flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-3xl bg-slate-50 px-1 py-3 text-center ring-1 ring-slate-100 transition active:scale-95">
                  <span aria-hidden className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl ${warna}`}>{ikon}</span>
                  <span className="text-xs leading-tight font-bold text-slate-700">{label}</span>
                </Link>
              ))}
            </div>
          ) : (
          <div className="grid gap-2">
            <Link href="/admin/penduduk" className="btn-ghost justify-start">👥 Cari / Tambah Penduduk</Link>
            <Link href="/admin/pendaftaran" className="btn-ghost justify-start">🪪 Pendaftaran Warga (Acc/Tolak)</Link>
            <Link href="/admin/bansos" className="btn-ghost justify-start">🤝 Bansos & Penyaluran</Link>
            <Link href="/admin/ojek" className="btn-ghost justify-start">🛵 Ojek & Antar Desa</Link>
            <Link href="/admin/struktur" className="btn-ghost justify-start">🏛️ Struktur Organisasi</Link>
            <Link href="/admin/pbb" className="btn-ghost justify-start">🧾 PBB &amp; Setoran RT</Link>
            <Link href="/admin/surat" className="btn-ghost justify-start">✉️ Buat Surat</Link>
            <Link href="/admin/pengajuan" className="btn-ghost justify-start">📝 Pengajuan Warga</Link>
            <Link href="/admin/laporan" className="btn-ghost justify-start">📣 Laporan Warga</Link>
            <Link href="/admin/konten" className="btn-ghost justify-start">📰 Berita, Galeri &amp; Toko</Link>
            <Link href="/admin/jadwal" className="btn-ghost justify-start">🗓️ Jadwal / Agenda</Link>
            <Link href="/admin/arsip" className="btn-ghost justify-start">🗄️ E-Arsip</Link>
            {data.role === "SUPER_ADMIN" && <a href="/api/admin/backup" className="btn-amber justify-start">⬇ 1-Klik Backup Database (.sql)</a>}
          </div>
          )}
          {!wilayah && data.jadwalTerdekat?.length > 0 && (
            <>
              <h3 className="mt-5 mb-2 text-sm font-bold">🗓️ Agenda Terdekat</h3>
              <ul className="space-y-2 text-xs text-slate-600">
                {data.jadwalTerdekat.map((j: any) => (
                  <li key={j.id}><strong className="text-slate-800">{j.judulKegiatan}</strong><br />{tanggalWaktu(j.tanggalMulai)} · {j.lokasi}</li>
                ))}
              </ul>
            </>
          )}
          {data.log.length > 0 && (
            <>
              <h3 className="mt-5 mb-2 text-sm font-bold">🧭 Audit Log Terakhir</h3>
              <ul className="space-y-1.5 text-xs text-slate-600">
                {data.log.map((l: any) => <li key={l.id}>{tanggalWaktu(l.createdAt)} — {l.aktor}: {l.aksi}</li>)}
              </ul>
            </>
          )}
        </Kartu>
      </div>

      {/* Demografi */}
      <div className={`mt-5 grid gap-4 ${wilayah ? "" : "md:grid-cols-3"}`}>
        <DaftarBar judul="Kelompok Umur" ikon="🎂" data={data.kelompokUmur} kosong="Belum ada data penduduk." />
        <DaftarBar judul="Pekerjaan Terbanyak" ikon="💼" data={data.pekerjaanTop} kosong="Belum ada data pekerjaan." />
        <DaftarBar judul="Pendidikan Terbanyak" ikon="🎓" data={data.pendidikanTop} kosong="Belum ada data pendidikan." />
      </div>

      {/* Aktivitas terakhir wilayah ini */}
      <div className={`mt-5 grid gap-4 ${wilayah ? "" : "lg:grid-cols-3"}`}>
        <Kartu>
          <h2 className="mb-3 font-bold">✉️ Surat Terakhir</h2>
          {!data.suratTerbaru?.length && <p className="text-sm text-slate-500">Belum ada surat.</p>}
          <ul className="space-y-3 text-sm">
            {(data.suratTerbaru ?? []).map((s: any) => (
              <li key={s.id}>
                <div className="flex items-start justify-between gap-2">
                  <strong className="min-w-0">{s.jenisSurat}</strong><StatusBadge status={s.statusPengajuan} />
                </div>
                <p className="text-xs text-slate-500">{s.pemohon ? `${s.pemohon.namaLengkap} · ${s.pemohon.dusun} RT ${s.pemohon.rt}/RW ${s.pemohon.rw}` : s.perihal} · {tanggal(s.createdAt)}</p>
              </li>
            ))}
          </ul>
          <Link href="/admin/surat" className="mt-3 inline-block text-sm font-bold text-teal-700 hover:underline">{rt ? "Lihat riwayat surat →" : "Buka persuratan →"}</Link>
        </Kartu>
        <Kartu>
          <h2 className="mb-3 font-bold">📝 Pengajuan Terakhir</h2>
          {!data.pengajuanTerbaru?.length && <p className="text-sm text-slate-500">Belum ada pengajuan perubahan data.</p>}
          <ul className="space-y-3 text-sm">
            {(data.pengajuanTerbaru ?? []).map((s: any) => (
              <li key={s.id}>
                <div className="flex items-start justify-between gap-2">
                  <strong className="min-w-0">{s.penduduk?.namaLengkap ?? "-"}</strong><StatusBadge status={s.status} />
                </div>
                <p className="text-xs text-slate-500">{s.alasan} · {tanggal(s.createdAt)}</p>
              </li>
            ))}
          </ul>
          <Link href="/admin/pengajuan" className="mt-3 inline-block text-sm font-bold text-teal-700 hover:underline">Buka pengajuan →</Link>
        </Kartu>
        <Kartu>
          <h2 className="mb-3 font-bold">📣 Laporan Terakhir</h2>
          {!data.laporanTerbaru?.length && <p className="text-sm text-slate-500">Belum ada laporan warga.</p>}
          <ul className="space-y-3 text-sm">
            {(data.laporanTerbaru ?? []).map((s: any) => (
              <li key={s.id}>
                <div className="flex items-start justify-between gap-2">
                  <strong className="min-w-0">{s.judul}</strong><StatusBadge status={s.status} />
                </div>
                <p className="text-xs text-slate-500">{s.namaPelapor} · {s.kategori} · {tanggal(s.createdAt)}</p>
              </li>
            ))}
          </ul>
          <Link href="/admin/laporan" className="mt-3 inline-block text-sm font-bold text-teal-700 hover:underline">Buka laporan →</Link>
        </Kartu>
      </div>

      {/* Grafik PBB */}
      <div className="card mt-6">
        <h2 className="mb-1 font-bold">🧾 Realisasi PBB per Tahun{wilayah ? ` (${labelWilayah} saya)` : ""}</h2>
        <p className="mb-4 text-xs text-slate-500">Target vs realisasi lunas. Tunggakan total {rupiah(data.tunggakan)}.</p>
        <div className={wilayah ? "h-56" : "h-72"}>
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
