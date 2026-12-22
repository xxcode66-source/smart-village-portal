"use client";
import { useState } from "react";
import Link from "next/link";
import { NavPublik, Kartu, ErrorBox, api } from "@/components/ui";

export default function DaftarWarga() {
  const [form, setForm] = useState({ nik: "", tanggalLahir: "", noHp: "", password: "" });
  const [error, setError] = useState("");
  const [sukses, setSukses] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setError(""); setSukses("");
    try {
      const d = await api<{ pesan: string }>("/api/auth/daftar-warga", { method: "POST", body: JSON.stringify(form) });
      setSukses(d.pesan);
      setLoading(false);
    } catch (err) { setError(err instanceof Error ? err.message : "Pendaftaran gagal."); setLoading(false); }
  }

  return (
    <div><NavPublik />
      <main className="mx-auto max-w-md px-4 py-14">
        <Kartu>
          <h1 className="text-xl font-extrabold text-emerald-950">Daftar Akun Warga</h1>
          <p className="mt-1 text-sm leading-relaxed text-slate-500">
            NIK + tanggal lahir dicocokkan ke data kependudukan desa. Setelah daftar, akun
            <strong> menunggu acc perangkat desa</strong> (terlihat nama + dusun/RT/RW Anda di menu
            Pendaftaran Warga admin) — setelah di-acc baru bisa login.
          </p>
          {sukses && (
            <div className="mt-4 rounded-2xl border border-teal-200 bg-teal-50 p-4 text-sm leading-relaxed text-teal-900">
              <p className="font-extrabold">✅ Pendaftaran diterima — menunggu acc</p>
              <p className="mt-1">{sukses}</p>
            </div>
          )}
          <form onSubmit={submit} className="mt-5 space-y-4">
            {error && <ErrorBox pesan={error} />}
            <div><label className="label">NIK (16 digit)</label><input className="input" inputMode="numeric" maxLength={16} value={form.nik} onChange={(e) => setForm({ ...form, nik: e.target.value.replace(/\D/g, "") })} required /></div>
            <div><label className="label">Tanggal Lahir</label><input className="input" type="date" value={form.tanggalLahir} onChange={(e) => setForm({ ...form, tanggalLahir: e.target.value })} required /></div>
            <div><label className="label">No. HP / WhatsApp</label><input className="input" inputMode="tel" value={form.noHp} onChange={(e) => setForm({ ...form, noHp: e.target.value })} required /></div>
            <div><label className="label">Password Baru (min. 6 karakter)</label><input className="input" type="password" minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required autoComplete="new-password" /></div>
            <button className="btn w-full" disabled={loading}>{loading ? "Memvalidasi…" : "Daftar (Menunggu Acc Desa)"}</button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-500">Sudah punya akun? <Link href="/login-warga" className="font-semibold text-teal-700">Login</Link></p>
        </Kartu>
      </main>
    </div>
  );
}
