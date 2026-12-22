"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { NavPublik, Kartu, ErrorBox, api } from "@/components/ui";

// v14: pintu masuk khusus driver. Akunnya tetap satu dengan Portal Warga
// (NIK + password yang sama, status driver AKTIF yang membedakan), tapi
// driver tidak perlu mampir dashboard warga dulu — login di sini langsung
// masuk Dashboard Driver untuk online dan menerima tawaran order.
export default function LoginDriver() {
  const router = useRouter();
  const [nik, setNik] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setError("");
    try {
      await api("/api/auth/warga", { method: "POST", body: JSON.stringify({ nik, password }) });
      router.push("/driver");
    } catch (err) { setError(err instanceof Error ? err.message : "Login driver gagal."); setLoading(false); }
  }

  return (
    <div><NavPublik />
      <main className="mx-auto max-w-md px-4 py-14">
        <Kartu>
          <p className="text-xs font-bold tracking-widest text-amber-600 uppercase">Ojek &amp; Antar Desa</p>
          <h1 className="mt-1 text-xl font-extrabold text-emerald-950">🛵 Login Driver</h1>
          <p className="mt-1 text-sm leading-relaxed text-slate-500">
            Masuk pakai <strong>NIK + password Portal Warga yang sama</strong> dengan pendaftaran
            driver Anda. Setelah login, Anda langsung masuk Dashboard Driver untuk
            menyalakan status online dan menerima tawaran order bergilir.
          </p>
          <form onSubmit={submit} className="mt-5 space-y-4">
            {error && <ErrorBox pesan={error} />}
            <div><label className="label">NIK Driver (16 digit)</label>
              <input className="input" inputMode="numeric" maxLength={16} value={nik}
                onChange={(e) => setNik(e.target.value.replace(/\D/g, ""))} required autoComplete="username" /></div>
            <div><label className="label">Password</label>
              <input className="input" type="password" value={password}
                onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" /></div>
            <button className="btn w-full !py-3.5" disabled={loading}>
              {loading ? "Memeriksa…" : "🛵 Masuk Dashboard Driver"}
            </button>
          </form>
          <p className="mt-4 rounded-xl bg-teal-50 p-3 text-xs leading-relaxed text-teal-900">
            Belum terdaftar sebagai driver? Login Portal Warga dulu, lalu daftar di halaman{" "}
            <Link href="/ojek" className="font-bold underline">Ojek Desa</Link> (motor, plat nomor,
            no. WA format 08…) — admin desa meng-acc, setelah itu login di sini bisa online.
            Pendaftaran yang masih menunggu acc belum bisa menerima order.
          </p>
          <p className="mt-3 text-center text-sm text-slate-500">
            Bukan driver? <Link href="/login-warga" className="font-semibold text-teal-700">Login Portal Warga</Link>
            {" · "}<Link href="/lupa-password" className="font-semibold text-teal-700">Lupa password</Link>
          </p>
        </Kartu>
      </main>
    </div>
  );
}
