"use client";
import { useCallback, useEffect, useState } from "react";
import { ShellAdmin, Kartu, Loading, ErrorBox, StatusBadge, PesanSukses, api } from "@/components/ui";
import { tanggalWaktu, linkWa } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function AdminPendaftaranPage() {
  const [data, setData] = useState<any>(null);
  const [reset, setReset] = useState<any>(null);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [status, setStatus] = useState("MENUNGGU");
  const [alasan, setAlasan] = useState<Record<number, string>>({});
  const [passwordBaru, setPasswordBaru] = useState<Record<number, string>>({});

  const muat = useCallback(async () => {
    try {
      setData(await api(`/api/admin/pendaftaran?status=${status}`));
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat."); }
    // Antrean reset hanya untuk Super Admin/Kades; role lain abaikan.
    try { setReset(await api("/api/admin/reset-password")); } catch { setReset(null); }
  }, [status]);
  useEffect(() => { muat(); }, [muat]);

  async function aksi(fn: () => Promise<any>, sukses: string) {
    setPesan("");
    try { await fn(); setPesan(sukses); muat(); }
    catch (err) { setPesan(err instanceof Error ? err.message : "Gagal."); }
  }

  if (error) return <ShellAdmin judul="Pendaftaran Warga"><ErrorBox pesan={error} /></ShellAdmin>;
  if (!data) return <ShellAdmin judul="Pendaftaran Warga"><Loading /></ShellAdmin>;

  return (
    <ShellAdmin judul="Pendaftaran Warga">
      <PesanSukses pesan={pesan} />
      <div className="mb-4 rounded-3xl bg-gradient-to-br from-emerald-900 to-teal-700 p-5 text-white">
        <p className="text-lg font-extrabold">🪪 {data.menunggu} pendaftaran menunggu acc</p>
        <p className="mt-1 text-sm text-teal-50">
          Warga yang baru daftar <strong>belum bisa login</strong> sebelum diterima di sini.
          {data.bolehMemutuskan
            ? " Periksa nama, dusun/RT/RW, dan nomor HP-nya, lalu Terima atau Tolak dengan alasan."
            : " Anda melihat pendaftar wilayah Anda; keputusan acc/tolak oleh Kadus/admin desa."}
        </p>
      </div>

      <div className="tanpa-scrollbar -mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1">
        {[["MENUNGGU", "Menunggu Acc"], ["AKTIF", "Sudah Aktif"], ["DITOLAK", "Ditolak"], ["SEMUA", "Semua"]].map(([nilai, label]) => (
          <button key={nilai} onClick={() => setStatus(nilai)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition active:scale-95 ${status === nilai ? "bg-teal-700 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
            {label}{nilai === "MENUNGGU" && data.menunggu ? ` (${data.menunggu})` : ""}
          </button>
        ))}
      </div>

      {data.daftar.length === 0 ? (
        <Kartu><p className="py-6 text-center text-sm text-slate-500">
          {status === "MENUNGGU" ? "🎉 Tidak ada pendaftaran yang menunggu. Antrean bersih." : "Tidak ada data pada filter ini."}
        </p></Kartu>
      ) : (
        <ul className="space-y-3">
          {data.daftar.map((a: any) => (
            <li key={a.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-lg leading-snug font-extrabold text-emerald-950">{a.penduduk.namaLengkap}</p>
                  <p className="mt-1 flex flex-wrap gap-1.5">
                    <span className="badge bg-teal-100 text-teal-800">📍 {a.penduduk.dusun}</span>
                    <span className="badge bg-sky-100 text-sky-800">RT {a.penduduk.rt} / RW {a.penduduk.rw}</span>
                    {a.penduduk.statusPenduduk !== "AKTIF" && <StatusBadge status={a.penduduk.statusPenduduk} />}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    NIK <span className="font-mono font-semibold">{a.nik}</span> · HP{" "}
                    <a href={linkWa(a.noHp, `Halo ${a.penduduk.namaLengkap}, ini perangkat desa soal pendaftaran akun Portal Warga Anda.`)}
                      target="_blank" rel="noreferrer" className="font-bold text-[#178a44] hover:underline">
                      💬 {a.noHp}
                    </a>
                  </p>
                  <p className="text-xs text-slate-400">Daftar {tanggalWaktu(a.createdAt)}
                    {a.diputuskanOleh ? ` · diputuskan ${a.diputuskanOleh} ${a.diputuskanPada ? tanggalWaktu(a.diputuskanPada) : ""}` : ""}
                  </p>
                  {a.catatanAdmin && <p className="mt-1.5 rounded-lg bg-red-50 p-2 text-xs font-semibold text-red-800">Alasan tolak: {a.catatanAdmin}</p>}
                </div>
                <StatusBadge status={a.status} />
              </div>
              {a.status === "MENUNGGU" && data.bolehMemutuskan && (
                <div className="mt-4 grid gap-2">
                  <input className="input" placeholder="Alasan bila menolak (wajib untuk Tolak, terlihat warga)"
                    value={alasan[a.id] ?? ""} onChange={(e) => setAlasan({ ...alasan, [a.id]: e.target.value })} />
                  <div className="flex gap-2">
                    <button className="min-h-12 flex-1 rounded-xl bg-teal-700 px-4 py-3 font-extrabold text-white transition active:scale-[0.98]"
                      onClick={() => aksi(
                        () => api("/api/admin/pendaftaran", { method: "PATCH", body: JSON.stringify({ id: a.id, aksi: "TERIMA" }) }),
                        `${a.penduduk.namaLengkap} diterima — sekarang bisa login Portal Warga. Kabari lewat WA bila perlu.`,
                      )}>
                      ✅ Terima (Acc)
                    </button>
                    <button className="min-h-12 flex-1 rounded-xl bg-red-600 px-4 py-3 font-extrabold text-white transition active:scale-[0.98]"
                      onClick={() => {
                        if ((alasan[a.id] ?? "").trim().length < 3) { setPesan("Tolak wajib pakai alasan yang jelas untuk warga."); return; }
                        aksi(
                          () => api("/api/admin/pendaftaran", { method: "PATCH", body: JSON.stringify({ id: a.id, aksi: "TOLAK", alasan: alasan[a.id] }) }),
                          `Pendaftaran ${a.penduduk.namaLengkap} ditolak dengan alasan. Warga melihat alasannya saat mencoba login.`,
                        );
                      }}>
                      ✕ Tolak
                    </button>
                  </div>
                </div>
              )}
              {a.status === "MENUNGGU" && !data.bolehMemutuskan && (
                <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                  Menunggu keputusan Kadus/admin desa. Bila ini warga Anda dan datanya benar, sampaikan ke Kadus/admin supaya segera di-acc.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {reset && (
        <div className="mt-8">
          <h2 className="mb-1 text-lg font-extrabold text-emerald-950">🔑 Antrean Lupa Password ({reset.menunggu} menunggu)</h2>
          <p className="mb-3 text-sm text-slate-500">
            Warga meminta reset lewat halaman Lupa Password (NIK + HP cocok).
            {reset.role === "SUPER_ADMIN"
              ? " Tetapkan password baru, lalu sampaikan ke warga lewat WA nomor terdaftar."
              : " Menetapkan password baru hanya Super Admin."}
          </p>
          {reset.daftar.filter((r: any) => r.status === "MENUNGGU").length === 0 ? (
            <Kartu><p className="text-sm text-slate-500">Tidak ada permintaan reset yang menunggu.</p></Kartu>
          ) : (
            <ul className="space-y-3">
              {reset.daftar.filter((r: any) => r.status === "MENUNGGU").map((r: any) => (
                <li key={r.id} className="card">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-extrabold text-emerald-950">{r.penduduk?.namaLengkap ?? "Warga"}</p>
                      <p className="text-sm text-slate-600">
                        NIK <span className="font-mono">{r.nik}</span>
                        {r.penduduk ? ` · ${r.penduduk.dusun} RT ${r.penduduk.rt}/RW ${r.penduduk.rw}` : ""} · HP{" "}
                        <a href={linkWa(r.noHp)} target="_blank" rel="noreferrer" className="font-bold text-[#178a44] hover:underline">💬 {r.noHp}</a>
                      </p>
                      <p className="text-xs text-slate-400">Diminta {tanggalWaktu(r.createdAt)}</p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                  {reset.role === "SUPER_ADMIN" && (
                    <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
                      <input className="input" placeholder="Password baru (min. 6 karakter)"
                        value={passwordBaru[r.id] ?? ""} onChange={(e) => setPasswordBaru({ ...passwordBaru, [r.id]: e.target.value })} />
                      <button className="min-h-11 rounded-xl bg-teal-700 px-4 py-2.5 font-extrabold text-white transition active:scale-95"
                        onClick={() => {
                          if ((passwordBaru[r.id] ?? "").length < 6) { setPesan("Password baru minimal 6 karakter."); return; }
                          aksi(
                            () => api("/api/admin/reset-password", { method: "PATCH", body: JSON.stringify({ id: r.id, aksi: "SELESAI", passwordBaru: passwordBaru[r.id] }) }),
                            "Password baru ditetapkan. Sampaikan ke warga lewat WA, sarankan segera menggantinya sendiri nanti.",
                          );
                        }}>
                        Tetapkan Password
                      </button>
                      <button className="min-h-11 rounded-xl bg-red-50 px-4 py-2.5 font-bold text-red-700 ring-1 ring-red-100 transition active:scale-95"
                        onClick={() => {
                          const alasanTolak = window.prompt("Alasan menolak permintaan reset:");
                          if (!alasanTolak) return;
                          aksi(
                            () => api("/api/admin/reset-password", { method: "PATCH", body: JSON.stringify({ id: r.id, aksi: "TOLAK", alasan: alasanTolak }) }),
                            "Permintaan reset ditolak.",
                          );
                        }}>
                        Tolak
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </ShellAdmin>
  );
}
