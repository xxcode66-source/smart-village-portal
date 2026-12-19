"use client";
import { useEffect, useState } from "react";
import { ShellAdmin, Kartu, Loading, ErrorBox, StatusBadge, PesanSukses, ModalGambarZoom, fotoKeDataUrl, api } from "@/components/ui";
import { KartuPbb } from "@/components/kartu-pbb";
import { rupiah, tanggal, tanggalWaktu, TAHUN_PBB, NAMA_DESA } from "@/lib/format";
import { WILAYAH, DAFTAR_DUSUN } from "@/lib/wilayah";

/* eslint-disable @typescript-eslint/no-explicit-any */

// Admin PBB v5: ringkasan, filter dusun/RW/RT + status tertaut,
// tambah SPPT (dropdown wilayah), taut NIK manual, mutasi pemilik
// A -> B, card rapi + modal detail zoom. Alur setoran RT -> desa
// tetap seperti v2.
export default function PbbPage() {
  const [q, setQ] = useState("");
  const [data, setData] = useState<any>(null);
  const [setoran, setSetoran] = useState<any>(null);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [tandaTerima, setTandaTerima] = useState<any>(null);
  const [formSetor, setFormSetor] = useState<any>(null);
  const [catatan, setCatatan] = useState<Record<number, string>>({});
  const [filterStatus, setFilterStatus] = useState("SEMUA");
  const [filterPbb, setFilterPbb] = useState({ dusun: "", rw: "", rt: "", status: "SEMUA" });
  const [buktiZoom, setBuktiZoom] = useState<any>(null);

  const tahunIni = new Date().getFullYear();
  const formTambahAwal = {
    nop: "", namaWpSppt: "", alamatObjek: "", dusun: "Dusun 1", rw: "001", rt: "001",
    luasBumi: "", luasBangunan: "0", nominal: "", tahunMulai: String(tahunIni), nikPemilik: "", namaPemilik: "",
  };
  const [tampilTambah, setTampilTambah] = useState(false);
  const [formTambah, setFormTambah] = useState<any>(formTambahAwal);
  const [cariPemilikTambah, setCariPemilikTambah] = useState("");
  const [hasilTambah, setHasilTambah] = useState<any[]>([]);

  // Modal taut / mutasi: {sppt, mode}
  const [modalPemilik, setModalPemilik] = useState<any>(null);
  const [cariOrang, setCariOrang] = useState("");
  const [hasilOrang, setHasilOrang] = useState<any[]>([]);
  const [orangTerpilih, setOrangTerpilih] = useState<any>(null);
  const [nikManual, setNikManual] = useState("");
  const [alasanMutasi, setAlasanMutasi] = useState("Jual beli");
  const [keteranganMutasi, setKeteranganMutasi] = useState("");
  const [gantiNamaWp, setGantiNamaWp] = useState(false);
  const [proses, setProses] = useState(false);

  async function muat(query = q, filter = filterPbb) {
    try {
      const params = new URLSearchParams({ q: query, status: filter.status });
      if (filter.dusun) params.set("dusun", filter.dusun);
      if (filter.rw) params.set("rw", filter.rw);
      if (filter.rt) params.set("rt", filter.rt);
      const [d, s] = await Promise.all([
        api<any>(`/api/pbb?${params.toString()}`),
        api<any>("/api/pbb/setoran"),
      ]);
      setData(d); setSetoran(s); setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); }
  }
  useEffect(() => { muat("", filterPbb); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const role = data?.role ?? setoran?.role ?? "";
  const pihakDesa = ["SUPER_ADMIN", "KADES", "KADUS"].includes(role);
  const bisaUbah = ["SUPER_ADMIN", "KADUS", "RW", "RT"].includes(role);
  const ringkasan = data?.ringkasan;

  function gantiFilterPbb(f: any) {
    setFilterPbb(f);
    muat(q, f);
  }

  async function cariPenduduk(kata: string, simpan: (rows: any[]) => void) {
    if (kata.trim().length < 2) { simpan([]); return; }
    try {
      const d = await api<any>(`/api/penduduk?q=${encodeURIComponent(kata.trim())}`);
      simpan((d.penduduk ?? []).slice(0, 8));
    } catch { simpan([]); }
  }

  async function kirimTambah(e: React.FormEvent) {
    e.preventDefault(); setPesan(""); setProses(true);
    try {
      const r = await api<any>("/api/pbb", {
        method: "POST",
        body: JSON.stringify({
          nop: formTambah.nop, namaWpSppt: formTambah.namaWpSppt, alamatObjek: formTambah.alamatObjek,
          dusun: formTambah.dusun, rw: formTambah.rw, rt: formTambah.rt,
          luasBumi: Number(formTambah.luasBumi), luasBangunan: Number(formTambah.luasBangunan || 0),
          nominal: Number(formTambah.nominal), tahunMulai: Number(formTambah.tahunMulai),
          nikPemilik: formTambah.nikPemilik || "",
        }),
      });
      setPesan(`SPPT NOP ${r.sppt.nop} a.n. ${r.sppt.namaWpSppt} ditambah di ${r.sppt.dusun} RT ${r.sppt.rt}/RW ${r.sppt.rw}${r.pemilik ? ` dan tertaut ke NIK ${r.pemilik.namaLengkap}` : " — belum tertaut NIK, tautkan dari tombol di kartunya"}. Tagihan ${formTambah.tahunMulai}–${tahunIni} tercatat belum bayar; tahun yang sudah lunas catat lewat tombol di kartunya.`);
      setFormTambah(formTambahAwal); setCariPemilikTambah(""); setHasilTambah([]); setTampilTambah(false);
      muat();
    } catch (err) { setPesan(err instanceof Error ? err.message : "Gagal menambah SPPT."); }
    finally { setProses(false); }
  }

  function bukaModalPemilik(sppt: any, mode: "taut" | "mutasi") {
    setModalPemilik({ sppt, mode });
    setCariOrang(""); setHasilOrang([]); setOrangTerpilih(null); setNikManual("");
    setAlasanMutasi("Jual beli"); setKeteranganMutasi(""); setGantiNamaWp(false);
  }

  async function kirimPemilik(e: React.FormEvent) {
    e.preventDefault(); setPesan("");
    const nikBaru = orangTerpilih?.nik ?? nikManual.replace(/\D/g, "");
    if (!/^\d{16}$/.test(nikBaru)) { setPesan("Pilih orangnya dari hasil pencarian, atau isi NIK 16 digit dengan benar."); return; }
    if (modalPemilik.mode === "mutasi" && !window.confirm(
      `Mutasi SPPT NOP ${modalPemilik.sppt.nop} ke ${orangTerpilih?.namaLengkap ?? nikBaru} (${alasanMutasi})? Pemilik lama jadi riwayat, pemilik baru yang aktif.`)) return;
    setProses(true);
    try {
      const r = await api<any>("/api/pbb", {
        method: "PATCH",
        body: JSON.stringify({
          aksi: modalPemilik.mode, nop: modalPemilik.sppt.nop, nikBaru,
          alasan: alasanMutasi, keterangan: keteranganMutasi, gantiNamaWp,
        }),
      });
      setPesan(r.pesan);
      setModalPemilik(null);
      muat();
    } catch (err) { setPesan(err instanceof Error ? err.message : "Gagal menyimpan."); }
    finally { setProses(false); }
  }

  async function kirimSetoran(e: React.FormEvent) {
    e.preventDefault(); setPesan("");
    try {
      await api("/api/pbb/setoran", {
        method: "POST",
        body: JSON.stringify({
          nop: formSetor.sppt.nop, tahun: formSetor.tagihan.tahun,
          nikPembayar: formSetor.nik, namaPembayar: formSetor.nama,
          buktiGambar: formSetor.bukti || null, keterangan: formSetor.keterangan,
        }),
      });
      setPesan(`Setoran PBB ${formSetor.sppt.nop} tahun ${formSetor.tagihan.tahun} a.n. ${formSetor.nama} terkirim ke desa. Status: MENUNGGU DESA — bawa uangnya ke kantor desa, desa approve baru jadi LUNAS.`);
      setFormSetor(null);
      muat();
    } catch (err) { setPesan(err instanceof Error ? err.message : "Gagal mengirim setoran."); }
  }

  async function aksiSetoran(s: any, aksi: string) {
    setPesan("");
    try {
      await api("/api/pbb/setoran", { method: "PATCH", body: JSON.stringify({ id: s.id, aksi, catatan: catatan[s.id] ?? "" }) });
      setPesan(
        aksi === "approve-desa" ? `Setoran a.n. ${s.namaPembayar} DISETUJUI desa — tagihan NOP ${s.nop} tahun ${s.tahun} sekarang LUNAS.`
        : aksi === "reject-desa" ? `Setoran a.n. ${s.namaPembayar} DITOLAK desa. Tagihan tetap belum bayar, RT perlu memperbaiki lalu kirim ulang.`
        : aksi === "approve-rt" ? `Bukti warga a.n. ${s.namaPembayar} disetujui RT — lanjut menunggu setoran ke desa.`
        : `Bukti warga a.n. ${s.namaPembayar} ditolak RT.`);
      if (aksi === "approve-desa") setTandaTerima({ sppt: { nop: s.nop, namaWpSppt: s.namaWpSppt ?? s.namaPembayar }, tagihan: { tahun: s.tahun, nominalPajak: s.nominal } });
      muat();
    } catch (err) { setPesan(err instanceof Error ? err.message : "Gagal memproses setoran."); }
  }

  async function bayarLangsung(sppt: any, tagihan: any) {
    if (!confirm(`Catat pelunasan langsung NOP ${sppt.nop} tahun ${tagihan.tahun} (${rupiah(tagihan.nominalPajak)})? Untuk pembayaran lewat RT di lapangan, pakai tombol "Kirim Bukti ke Desa" agar ada verifikasi.`)) return;
    setPesan("");
    try {
      await api("/api/pbb/bayar", { method: "POST", body: JSON.stringify({ nop: sppt.nop, tahun: tagihan.tahun }) });
      setPesan(`Pelunasan NOP ${sppt.nop} tahun ${tagihan.tahun} tercatat.`);
      setTandaTerima({ sppt, tagihan });
      muat();
    } catch (e) { setPesan(e instanceof Error ? e.message : "Gagal mencatat."); }
  }

  const daftarSetoran = (setoran?.setoran ?? []).filter((s: any) => filterStatus === "SEMUA" || s.status === filterStatus);
  const menunggu = (setoran?.setoran ?? []).filter((s: any) => s.status.startsWith("MENUNGGU")).length;
  const rwFilter = filterPbb.dusun ? Object.keys(WILAYAH[filterPbb.dusun]) : [...new Set(Object.values(WILAYAH).flatMap((r) => Object.keys(r)))].sort();
  const rtFilter = filterPbb.dusun && filterPbb.rw
    ? Array.from({ length: WILAYAH[filterPbb.dusun][filterPbb.rw] }, (_, i) => String(i + 1).padStart(3, "0"))
    : [];

  return (
    <ShellAdmin judul="PBB — SPPT, Taut NIK, Mutasi & Setoran RT">
      <div className="no-print mb-4 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-sm text-teal-950">
        <strong>Cara kerja PBB di sini:</strong> setiap SPPT (NOP = PBB ID) <strong>tertaut NIK pemilik aktualnya</strong> —
        SPPT yang belum tertaut tidak muncul di Portal Warga siapa pun, tautkan manual dari tombol di kartunya.
        Kalau tanah/rumah berpindah tangan (jual-beli/waris/hibah), RT pakai tombol <strong>Mutasi Pemilik (A → B)</strong>:
        pemilik lama jadi riwayat, B yang aktif. Bayar tetap lewat RT: warga bayar → RT kirim bukti →
        <strong> desa approve = LUNAS</strong>. Data yang tampil sekarang masih <strong>data dummy/contoh</strong>.
      </div>
      <PesanSukses pesan={pesan} />
      {error && <ErrorBox pesan={error} />}

      {/* RINGKASAN */}
      {ringkasan && (
        <section className="no-print mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ["🧾 Total SPPT", String(ringkasan.totalSppt), "di wilayah akses Anda", "SEMUA"],
            ["🔗 Tertaut NIK", String(ringkasan.tertaut), "muncul di Portal Warga pemiliknya", "TERTAUT"],
            ["⚠️ Belum Tertaut", String(ringkasan.belumTertaut), "perlu ditautkan manual", "BELUM_TERTAUT"],
            ["💸 Tunggakan", rupiah(ringkasan.totalTunggakan), `${ringkasan.tahunTunggakan} tagihan tahun belum bayar`, "TUNGGAKAN"],
          ].map(([judul, nilai, sub, status]) => (
            <button key={judul} type="button" onClick={() => gantiFilterPbb({ ...filterPbb, status })}
              className={`rounded-3xl border p-4 text-left shadow-sm transition active:scale-[0.98] ${filterPbb.status === status ? "border-teal-600 bg-teal-700 text-white" : "border-slate-200/90 bg-white"}`}>
              <p className={`text-xs font-bold tracking-wide uppercase ${filterPbb.status === status ? "text-teal-100" : "text-slate-500"}`}>{judul}</p>
              <p className={`mt-1 text-2xl font-extrabold ${filterPbb.status === status ? "text-white" : "text-emerald-950"}`}>{nilai}</p>
              <p className={`mt-0.5 text-xs ${filterPbb.status === status ? "text-teal-100" : "text-slate-400"}`}>{sub} · ketuk untuk filter</p>
            </button>
          ))}
        </section>
      )}

      {/* ANTREAN SETORAN */}
      <section className="no-print mb-8">
        <h2 className="mb-3 text-lg font-extrabold text-emerald-950">
          📥 Antrean Setoran PBB {menunggu > 0 && <span className="badge bg-amber-100 text-amber-800">{menunggu} menunggu</span>}
        </h2>
        <div className="mb-3 flex flex-wrap gap-2">
          {["SEMUA", "MENUNGGU_RT", "MENUNGGU_DESA", "DISETUJUI", "DITOLAK"].map((f) => (
            <button key={f} onClick={() => setFilterStatus(f)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${filterStatus === f ? "bg-teal-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
              {f === "SEMUA" ? "Semua" : f.replaceAll("_", " ")}
            </button>
          ))}
        </div>
        {!setoran && !error && <Loading />}
        {setoran && daftarSetoran.length === 0 && <Kartu><p className="text-sm text-slate-500">Tidak ada setoran pada filter ini.</p></Kartu>}
        <div className="space-y-3">
          {daftarSetoran.map((s: any) => (
            <Kartu key={s.id}>
              <div className="flex flex-wrap gap-4">
                {s.buktiGambar ? (
                  <button type="button" onClick={() => setBuktiZoom(s)} title="Klik untuk zoom bukti" className="shrink-0 transition active:scale-95">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.buktiGambar} alt={`Bukti bayar ${s.namaPembayar}`} className="h-28 w-28 rounded-xl border border-slate-200 object-cover" />
                    <span className="mt-1 block text-center text-[11px] font-bold text-teal-700">🔍 Zoom bukti</span>
                  </button>
                ) : (
                  <div className="flex h-28 w-28 shrink-0 flex-col items-center justify-center rounded-xl bg-slate-100 text-center text-xs text-slate-400">
                    <span className="text-2xl" aria-hidden>🧾</span>Tanpa foto bukti
                  </div>
                )}
                <div className="min-w-60 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-extrabold text-emerald-950">{s.namaPembayar}</h3>
                    <StatusBadge status={s.status} />
                    <span className="badge bg-slate-100 text-slate-600">{s.sumber === "RT" ? "Dikirim RT" : "Dikirim warga"}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    NIK <span className="font-mono">{s.nikPembayar}</span> · NOP <span className="font-mono">{s.nop}</span> · Tahun {s.tahun} · <strong>{rupiah(s.nominal)}</strong>
                  </p>
                  <p className="text-xs text-slate-400">
                    {s.namaWpSppt ? `WP di SPPT: ${s.namaWpSppt} · ` : ""}{s.wilayahSppt ? `${s.wilayahSppt.dusun} RT ${s.wilayahSppt.rt}/RW ${s.wilayahSppt.rw} · ` : ""}
                    Diajukan {s.diajukanOleh} · {tanggalWaktu(s.createdAt)}
                  </p>
                  {s.keterangan && <p className="mt-1 text-sm text-slate-500">“{s.keterangan}”</p>}
                  {s.status === "DITOLAK" && s.catatanPenolakan && <p className="mt-1 rounded-lg bg-red-50 p-2 text-sm text-red-700">Alasan ditolak: {s.catatanPenolakan}</p>}
                  {s.status === "DISETUJUI" && <p className="mt-1 text-sm font-semibold text-emerald-700">✅ Diverifikasi {s.verifikatorDesa} — tagihan LUNAS.</p>}

                  {s.status === "MENUNGGU_RT" && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button className="btn !px-3.5 !py-2 text-xs" onClick={() => aksiSetoran(s, "approve-rt")}>✅ RT: Uang Sudah Saya Terima, Setujui</button>
                      <button className="btn-merah !px-3.5 !py-2 text-xs" onClick={() => aksiSetoran(s, "reject-rt")}>Tolak (uang/bukti tidak cocok)</button>
                    </div>
                  )}
                  {s.status === "MENUNGGU_DESA" && (
                    pihakDesa ? (
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                        <input className="input flex-1 !py-2" placeholder="Alasan bila ditolak (wajib untuk reject)…"
                          value={catatan[s.id] ?? ""} onChange={(e) => setCatatan({ ...catatan, [s.id]: e.target.value })} />
                        <div className="flex shrink-0 gap-2">
                          <button className="btn !px-3.5 !py-2 text-xs" onClick={() => aksiSetoran(s, "approve-desa")}>✅ Desa: Uang Diterima, Approve → LUNAS</button>
                          <button className="btn-merah !px-3.5 !py-2 text-xs" onClick={() => aksiSetoran(s, "reject-desa")}>Reject</button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-sm font-semibold text-amber-700">⏳ Menunggu RT menyetor uang ke desa &amp; verifikasi pihak desa.</p>
                    )
                  )}
                </div>
              </div>
            </Kartu>
          ))}
        </div>
      </section>

      {/* FORM KIRIM BUKTI */}
      {formSetor && (
        <form onSubmit={kirimSetoran} className="card no-print mb-8 border-2 !border-teal-600">
          <h2 className="font-extrabold text-emerald-950">Kirim Bukti Pembayaran ke Desa</h2>
          <p className="mt-1 text-sm text-slate-500">
            NOP {formSetor.sppt.nop} · Tahun {formSetor.tagihan.tahun} · {rupiah(formSetor.tagihan.nominalPajak)} · WP di SPPT: {formSetor.sppt.namaWpSppt}
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div><label className="label">Nama Pembayar (yang bayar di lapangan)</label>
              <input className="input" required value={formSetor.nama} onChange={(e) => setFormSetor({ ...formSetor, nama: e.target.value })} /></div>
            <div><label className="label">NIK Pembayar (16 digit)</label>
              <input className="input" required inputMode="numeric" maxLength={16} value={formSetor.nik}
                onChange={(e) => setFormSetor({ ...formSetor, nik: e.target.value.replace(/\D/g, "") })} /></div>
            <div><label className="label">Keterangan (opsional)</label>
              <input className="input" placeholder="mis. bayar tunai di rumah warga" value={formSetor.keterangan}
                onChange={(e) => setFormSetor({ ...formSetor, keterangan: e.target.value })} /></div>
            <div>
              <label className="label">Foto Bukti Pembayaran</label>
              <label className="btn-ghost w-full cursor-pointer">📷 {formSetor.bukti ? "Ganti Foto Bukti" : "Ambil / Pilih Foto Bukti"}
                <input type="file" accept="image/*" capture="environment" className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]; e.target.value = "";
                    if (file) { try { setFormSetor((f: any) => ({ ...f, bukti: "" })); const url = await fotoKeDataUrl(file); setFormSetor((f: any) => ({ ...f, bukti: url })); } catch { setPesan("Foto gagal diproses."); } }
                  }} />
              </label>
            </div>
          </div>
          {formSetor.bukti && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={formSetor.bukti} alt="Pratinjau bukti" className="mt-3 h-44 rounded-xl border border-slate-200 object-cover" />
          )}
          <div className="mt-4 flex gap-2">
            <button className="btn">Kirim ke Desa (Menunggu Verifikasi)</button>
            <button type="button" className="btn-ghost" onClick={() => setFormSetor(null)}>Batal</button>
          </div>
        </form>
      )}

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

      {/* DAFTAR SPPT */}
      <div className="no-print mb-3 flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-extrabold text-emerald-950">Daftar SPPT &amp; Pemiliknya</h2>
        {bisaUbah ? (
          <button type="button" className="btn ml-auto !px-4 !py-2.5 text-sm" onClick={() => setTampilTambah((v) => !v)}>
            {tampilTambah ? "Tutup Form" : "➕ Tambah SPPT"}
          </button>
        ) : role === "KADES" ? (
          <span className="badge ml-auto bg-slate-100 text-slate-600">Kades: monitoring, perubahan oleh perangkat wilayah</span>
        ) : null}
      </div>

      {/* FORM TAMBAH SPPT */}
      {tampilTambah && bisaUbah && (
        <form onSubmit={kirimTambah} className="card no-print mb-6 border-2 !border-teal-600">
          <h3 className="font-extrabold text-emerald-950">➕ Tambah SPPT Baru</h3>
          <p className="mt-1 text-sm text-slate-500">
            NOP adalah PBB ID-nya (titik/spasi boleh, dibersihkan sistem). Dusun/RW/RT dipilih dari dropdown
            struktur desa — bukan ketik bebas — supaya rekap per RT tidak pecah. Pemilik boleh langsung ditautkan
            ke NIK, atau dikosongkan untuk ditautkan manual nanti.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div><label className="label">NOP (PBB ID)</label>
              <input className="input font-mono" required inputMode="numeric" placeholder="mis. 32.15.000.001.001-0001.0" value={formTambah.nop}
                onChange={(e) => setFormTambah({ ...formTambah, nop: e.target.value })} /></div>
            <div><label className="label">Nama WP di SPPT</label>
              <input className="input" required placeholder="Nama tercetak di SPPT" value={formTambah.namaWpSppt}
                onChange={(e) => setFormTambah({ ...formTambah, namaWpSppt: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className="label">Alamat Objek Pajak</label>
              <input className="input" required placeholder="mis. Jl. Contoh No. 1 / Sawah Blok A" value={formTambah.alamatObjek}
                onChange={(e) => setFormTambah({ ...formTambah, alamatObjek: e.target.value })} /></div>
            <div><label className="label">Dusun</label>
              <select className="input" value={formTambah.dusun}
                onChange={(e) => { const d = e.target.value; setFormTambah({ ...formTambah, dusun: d, rw: Object.keys(WILAYAH[d])[0], rt: "001" }); }}>
                {DAFTAR_DUSUN.map((d) => <option key={d}>{d}</option>)}
              </select></div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="label">RW</label>
                <select className="input" value={formTambah.rw} onChange={(e) => setFormTambah({ ...formTambah, rw: e.target.value, rt: "001" })}>
                  {Object.keys(WILAYAH[formTambah.dusun]).map((r) => <option key={r} value={r}>RW {r}</option>)}
                </select></div>
              <div><label className="label">RT</label>
                <select className="input" value={formTambah.rt} onChange={(e) => setFormTambah({ ...formTambah, rt: e.target.value })}>
                  {Array.from({ length: WILAYAH[formTambah.dusun][formTambah.rw] }, (_, i) => String(i + 1).padStart(3, "0"))
                    .map((r) => <option key={r} value={r}>RT {r}</option>)}
                </select></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="label">Luas Bumi (m²)</label>
                <input className="input" required type="number" min={0} value={formTambah.luasBumi}
                  onChange={(e) => setFormTambah({ ...formTambah, luasBumi: e.target.value })} /></div>
              <div><label className="label">Luas Bangunan (m²)</label>
                <input className="input" type="number" min={0} value={formTambah.luasBangunan}
                  onChange={(e) => setFormTambah({ ...formTambah, luasBangunan: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="label">Nominal PBB / Tahun (Rp)</label>
                <input className="input" required type="number" min={1} placeholder="mis. 150000" value={formTambah.nominal}
                  onChange={(e) => setFormTambah({ ...formTambah, nominal: e.target.value })} /></div>
              <div><label className="label">Tagihan Mulai Tahun</label>
                <select className="input" value={formTambah.tahunMulai} onChange={(e) => setFormTambah({ ...formTambah, tahunMulai: e.target.value })}>
                  {TAHUN_PBB.map((t) => <option key={t} value={t}>{t}{t === tahunIni ? " (tahun ini saja)" : `–${tahunIni}`}</option>)}
                </select></div>
            </div>
            <div className="sm:col-span-2">
              <label className="label">Pemilik Aktual — cari nama/NIK (boleh dikosongkan, tautkan manual nanti)</label>
              {formTambah.nikPemilik ? (
                <p className="flex flex-wrap items-center gap-2 rounded-xl bg-teal-50 p-3 text-sm font-semibold text-teal-900 ring-1 ring-teal-100">
                  🔗 {formTambah.namaPemilik} · NIK <span className="font-mono">{formTambah.nikPemilik}</span>
                  <button type="button" className="ml-auto font-bold text-red-600" onClick={() => setFormTambah({ ...formTambah, nikPemilik: "", namaPemilik: "" })}>Lepas</button>
                </p>
              ) : (
                <>
                  <input className="input" placeholder="Ketik nama pemilik atau NIK…" value={cariPemilikTambah}
                    onChange={(e) => { setCariPemilikTambah(e.target.value); cariPenduduk(e.target.value, setHasilTambah); }} />
                  {hasilTambah.length > 0 && (
                    <ul className="mt-2 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white text-sm">
                      {hasilTambah.map((p: any) => (
                        <li key={p.nik}>
                          <button type="button" className="w-full p-3 text-left transition hover:bg-teal-50"
                            onClick={() => { setFormTambah({ ...formTambah, nikPemilik: p.nik, namaPemilik: p.namaLengkap }); setHasilTambah([]); setCariPemilikTambah(""); }}>
                            <strong>{p.namaLengkap}</strong> <span className="font-mono text-xs text-slate-500">NIK {p.nik}</span>
                            <span className="block text-xs text-slate-400">{p.dusun} RT {p.rt}/RW {p.rw}{p.statusPenduduk !== "AKTIF" ? ` · ${p.statusPenduduk}` : ""}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button className="btn" disabled={proses}>{proses ? "Menyimpan…" : "Simpan SPPT"}</button>
            <button type="button" className="btn-ghost" onClick={() => setTampilTambah(false)}>Batal</button>
          </div>
        </form>
      )}

      {/* CARI + FILTER */}
      <form onSubmit={(e) => { e.preventDefault(); muat(q); }} className="no-print mb-3 flex gap-2">
        <input className="input" placeholder="🔍 Cari NIK pemilik / nama pemilik / nama WP di SPPT / NOP…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn shrink-0">Cari</button>
      </form>
      <div className="no-print mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <select className="input !py-2.5" value={filterPbb.dusun} aria-label="Filter dusun"
          onChange={(e) => gantiFilterPbb({ ...filterPbb, dusun: e.target.value, rw: "", rt: "" })}>
          <option value="">Semua Dusun</option>{DAFTAR_DUSUN.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select className="input !py-2.5" value={filterPbb.rw} aria-label="Filter RW"
          onChange={(e) => gantiFilterPbb({ ...filterPbb, rw: e.target.value, rt: "" })}>
          <option value="">Semua RW</option>{rwFilter.map((r) => <option key={r} value={r}>RW {r}</option>)}
        </select>
        <select className="input !py-2.5" value={filterPbb.rt} aria-label="Filter RT" disabled={!rtFilter.length}
          onChange={(e) => gantiFilterPbb({ ...filterPbb, rt: e.target.value })}>
          <option value="">Semua RT</option>{rtFilter.map((r) => <option key={r} value={r}>RT {r}</option>)}
        </select>
        <select className="input !py-2.5" value={filterPbb.status} aria-label="Filter status SPPT"
          onChange={(e) => gantiFilterPbb({ ...filterPbb, status: e.target.value })}>
          <option value="SEMUA">Semua status</option>
          <option value="TERTAUT">🔗 Tertaut NIK</option>
          <option value="BELUM_TERTAUT">⚠️ Belum tertaut</option>
          <option value="TUNGGAKAN">💸 Ada tunggakan</option>
          <option value="LUNAS">✅ Lunas semua</option>
        </select>
      </div>

      {!data && !error && <Loading />}
      <div className="no-print grid gap-4 xl:grid-cols-2">
        {data?.sppt.map((s: any) => {
          const aktif = s.kepemilikan.filter((k: any) => k.statusKepemilikan === "AKTIF");
          const pemilik = aktif[0]?.penduduk ?? null;
          return (
            <KartuPbb
              key={s.nop}
              sppt={s}
              pemilik={pemilik}
              onTahunBelumBayar={(tag) => setFormSetor({
                sppt: s, tagihan: tag, nik: pemilik?.nik ?? "", nama: pemilik?.namaLengkap ?? s.namaWpSppt, bukti: "", keterangan: "",
              })}
              labelTahunBelumBayar="📷 Kirim Bukti"
              aksi={bisaUbah ? (
                <>
                  {aktif.length === 0 ? (
                    <button type="button" className="btn !px-4 !py-2.5 text-sm" onClick={() => bukaModalPemilik(s, "taut")}>
                      🔗 Tautkan ke NIK
                    </button>
                  ) : (
                    <button type="button" className="btn !px-4 !py-2.5 text-sm" onClick={() => bukaModalPemilik(s, "mutasi")}>
                      🔁 Mutasi Pemilik (A → B)
                    </button>
                  )}
                  {s.tagihan.some((t: any) => t.statusBayar === "BELUM_BAYAR") && (
                    <button type="button" className="btn-ghost !px-3 !py-2.5 text-xs text-slate-400"
                      onClick={() => {
                        const tag = [...s.tagihan].filter((t: any) => t.statusBayar === "BELUM_BAYAR").sort((a: any, b: any) => a.tahun - b.tahun)[0];
                        bayarLangsung(s, tag);
                      }}>
                      catat lunas langsung (tahun tertua)
                    </button>
                  )}
                </>
              ) : undefined}
            />
          );
        })}
      </div>
      {data && data.sppt.length === 0 && (
        <Kartu><p className="text-sm text-slate-500">Tidak ada SPPT cocok di wilayah akses Anda dengan filter ini. Coba longgarkan filter dusun/RW/RT/status.</p></Kartu>
      )}

      {/* MODAL TAUT / MUTASI */}
      {modalPemilik && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setModalPemilik(null)} role="dialog" aria-modal="true">
          <form onSubmit={kirimPemilik} onClick={(e) => e.stopPropagation()}
            className="max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6">
            <h3 className="text-lg font-extrabold text-emerald-950">
              {modalPemilik.mode === "taut" ? "🔗 Tautkan SPPT ke NIK Pemilik" : "🔁 Mutasi Pemilik SPPT (A → B)"}
            </h3>
            <div className="mt-3 rounded-2xl bg-slate-50 p-3.5 text-sm ring-1 ring-slate-100">
              <p><strong>NOP {modalPemilik.sppt.nop}</strong> · WP di SPPT: {modalPemilik.sppt.namaWpSppt}</p>
              <p className="mt-0.5 text-slate-500">{modalPemilik.sppt.alamatObjek} · {modalPemilik.sppt.dusun} RT {modalPemilik.sppt.rt}/RW {modalPemilik.sppt.rw}</p>
              {modalPemilik.mode === "mutasi" && (
                <p className="mt-1.5 font-semibold text-amber-800">
                  Pemilik sekarang (A): {modalPemilik.sppt.kepemilikan.filter((k: any) => k.statusKepemilikan === "AKTIF")
                    .map((k: any) => `${k.penduduk.namaLengkap} (NIK ${k.penduduk.nik})`).join(", ")}
                  <span className="block text-xs font-normal text-slate-500">
                    Setelah mutasi, A jadi riwayat lama dan PBB ini hilang dari Portal Warga A, muncul di Portal Warga B.
                    Nama tercetak di SPPT fisik tetap urusan Bapenda kabupaten.
                  </span>
                </p>
              )}
            </div>

            <label className="label mt-4">{modalPemilik.mode === "taut" ? "Pemiliknya siapa? Cari nama / NIK" : "Pemilik baru (B) siapa? Cari nama / NIK"}</label>
            {orangTerpilih ? (
              <p className="flex flex-wrap items-center gap-2 rounded-xl bg-teal-50 p-3 text-sm font-semibold text-teal-900 ring-1 ring-teal-100">
                👤 {orangTerpilih.namaLengkap} · NIK <span className="font-mono">{orangTerpilih.nik}</span>
                <span className="text-xs font-normal text-slate-500">{orangTerpilih.dusun} RT {orangTerpilih.rt}/RW {orangTerpilih.rw}</span>
                <button type="button" className="ml-auto font-bold text-red-600" onClick={() => setOrangTerpilih(null)}>Ganti</button>
              </p>
            ) : (
              <>
                <input className="input" placeholder="Ketik nama atau NIK pemilik baru…" value={cariOrang} autoFocus
                  onChange={(e) => { setCariOrang(e.target.value); cariPenduduk(e.target.value, setHasilOrang); }} />
                {hasilOrang.length > 0 && (
                  <ul className="mt-2 divide-y divide-slate-100 rounded-2xl border border-slate-200 text-sm">
                    {hasilOrang.map((p: any) => (
                      <li key={p.nik}>
                        <button type="button" className="w-full p-3 text-left transition hover:bg-teal-50" onClick={() => { setOrangTerpilih(p); setHasilOrang([]); }}>
                          <strong>{p.namaLengkap}</strong> <span className="font-mono text-xs text-slate-500">NIK {p.nik}</span>
                          <span className="block text-xs text-slate-400">{p.dusun} RT {p.rt}/RW {p.rw}{p.statusPenduduk !== "AKTIF" ? ` · ⚠️ ${p.statusPenduduk}` : ""}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <label className="label mt-3">…atau isi NIK manual (16 digit, bila orangnya di luar wilayah pencarian Anda)</label>
                <input className="input font-mono" inputMode="numeric" maxLength={16} placeholder="3200…" value={nikManual}
                  onChange={(e) => setNikManual(e.target.value.replace(/\D/g, ""))} />
              </>
            )}

            {modalPemilik.mode === "mutasi" && (
              <>
                <label className="label mt-4">Alasan mutasi</label>
                <select className="input" value={alasanMutasi} onChange={(e) => setAlasanMutasi(e.target.value)}>
                  {["Jual beli", "Waris", "Hibah", "Tukar guling", "Koreksi data", "Lainnya"].map((a) => <option key={a}>{a}</option>)}
                </select>
              </>
            )}
            <label className="label mt-3">Keterangan (opsional)</label>
            <textarea className="input" rows={2}
              placeholder={modalPemilik.mode === "mutasi" ? "mis. Dibeli B tahun 2025, SPPT fisik masih nama A, menunggu balik nama Bapenda" : "mis. SPPT lama baru ketahuan pemiliknya"}
              value={keteranganMutasi} onChange={(e) => setKeteranganMutasi(e.target.value)} />
            <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm text-slate-600">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-teal-700" checked={gantiNamaWp} onChange={(e) => setGantiNamaWp(e.target.checked)} />
              <span>Sekalian ganti <strong>nama WP yang tampil di sistem</strong> jadi nama pemilik baru.
                <span className="block text-xs text-slate-400">Kosongkan bila nama di SPPT fisik masih nama lama dan mau ditampilkan apa adanya.</span></span>
            </label>

            <div className="mt-5 flex gap-2">
              <button className="btn flex-1" disabled={proses}>
                {proses ? "Menyimpan…" : modalPemilik.mode === "taut" ? "🔗 Tautkan Sekarang" : "🔁 Mutasikan Sekarang"}
              </button>
              <button type="button" className="btn-ghost" onClick={() => setModalPemilik(null)}>Batal</button>
            </div>
          </form>
        </div>
      )}

      {buktiZoom && (
        <ModalGambarZoom
          src={buktiZoom.buktiGambar}
          judul={`Bukti bayar PBB ${buktiZoom.tahun} — ${buktiZoom.namaPembayar}`}
          keterangan={`NOP ${buktiZoom.nop} · ${rupiah(buktiZoom.nominal)} · diajukan ${buktiZoom.diajukanOleh}`}
          onClose={() => setBuktiZoom(null)}
        />
      )}
    </ShellAdmin>
  );
}
