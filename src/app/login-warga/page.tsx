"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { NavPublik, Kartu, ErrorBox, api } from "@/components/ui";

export default function LoginWarga() {
  const router = useRouter();
  const [nik, setNik] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setError("");
    try {
      await api("/api/auth/warga", { method: "POST", body: JSON.stringify({ nik, password }) });
      const next = new URLSearchParams(window.location.search).get("next");
      router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/warga/dashboard");
    } catch (err) { setError(err instanceof Error ? err.message : "Login gagal."); setLoading(false); }
  }

  return (
    <div><NavPublik />
      <main className="mx-auto max-w-md px-4 py-14">
        <Kartu>
          <h1 className="text-xl font-extrabold text-emerald-950">Portal Warga</h1>
          <p className="mt-1 text-sm text-slate-500">Lihat data keluarga, bansos, PBB, dan ajukan surat dari rumah.</p>
          <form onSubmit={submit} className="mt-5 space-y-4">
            {error && <ErrorBox pesan={error} />}
            <div><label className="label">NIK (16 digit)</label><input className="input" inputMode="numeric" maxLength={16} value={nik} onChange={(e) => setNik(e.target.value.replace(/\D/g, ""))} required /></div>
            <div><label className="label">Password</label><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" /></div>
            <button className="btn w-full" disabled={loading}>{loading ? "Memeriksa…" : "Masuk"}</button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-500">
            Lupa password? <Link href="/lupa-password" className="font-semibold text-teal-700">Minta reset ke desa</Link>
          </p>
          <p className="mt-1.5 text-center text-sm text-slate-500">
            Driver ojek desa? <Link href="/login-driver" className="font-semibold text-teal-700">Login Driver di sini</Link><br />
            Belum punya akun? <Link href="/daftar-warga" className="font-semibold text-teal-700">Daftar dengan NIK</Link>
            {" · "}<Link href="/cek-status" className="font-semibold text-teal-700">Cek status pengajuan</Link>
          </p>
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-center text-xs leading-relaxed text-amber-900">
            Baru daftar? Akun menunggu acc perangkat desa dulu sebelum bisa login.
            Bila ditolak, alasannya muncul di sini saat Anda mencoba masuk.
          </p>
        </Kartu>
      </main>
    </div>
  );
}
