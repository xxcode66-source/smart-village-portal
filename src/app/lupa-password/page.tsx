"use client";
import { useState } from "react";
import Link from "next/link";
import { NavPublik, Kartu, ErrorBox, PesanSukses, api } from "@/components/ui";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function LupaPasswordPage() {
  const [nik, setNik] = useState("");
  const [noHp, setNoHp] = useState("");
  const [error, setError] = useState("");
  const [sukses, setSukses] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(""); setSukses("");
    try {
      const d = await api<any>("/api/auth/lupa-password", {
        method: "POST",
        body: JSON.stringify({ nik, noHp }),
      });
      setSukses(d.pesan);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Permintaan gagal dikirim.");
    } finally { setLoading(false); }
  }

  return (
    <div><NavPublik />
      <main className="mx-auto max-w-md px-4 py-14">
        <Kartu>
          <h1 className="text-xl font-extrabold text-emerald-950">🔑 Lupa Password Warga</h1>
          <p className="mt-1 text-sm leading-relaxed text-slate-500">
            Isi NIK dan nomor HP yang dipakai saat mendaftar. Permintaan Anda masuk antrean
            perangkat desa — password baru ditetapkan desa setelah verifikasi, lalu disampaikan
            lewat nomor HP/WhatsApp tersebut. Demi keamanan, password tidak diganti otomatis
            hanya dengan modal NIK + nomor HP.
          </p>
          <form onSubmit={submit} className="mt-5 space-y-4">
            {error && <ErrorBox pesan={error} />}
            <PesanSukses pesan={sukses} />
            <div><label className="label">NIK (16 digit)</label>
              <input className="input" inputMode="numeric" maxLength={16} value={nik}
                onChange={(e) => setNik(e.target.value.replace(/\D/g, ""))} required /></div>
            <div><label className="label">No. HP / WhatsApp terdaftar</label>
              <input className="input" inputMode="tel" placeholder="08…" value={noHp}
                onChange={(e) => setNoHp(e.target.value)} required /></div>
            <button className="btn w-full !py-3.5" disabled={loading}>
              {loading ? "Mengirim…" : "Minta Reset Password ke Desa"}
            </button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-500">
            Ingat passwordnya? <Link href="/login-warga" className="font-semibold text-teal-700">Login</Link>
            {" · "}Belum punya akun? <Link href="/daftar-warga" className="font-semibold text-teal-700">Daftar</Link>
          </p>
        </Kartu>
      </main>
    </div>
  );
}
