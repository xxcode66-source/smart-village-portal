"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { NavPublik, Kartu, ErrorBox, api } from "@/components/ui";

export default function LoginAdmin() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setError("");
    try {
      await api("/api/auth/admin", { method: "POST", body: JSON.stringify({ username, password }) });
      router.push("/admin");
    } catch (err) { setError(err instanceof Error ? err.message : "Login gagal."); setLoading(false); }
  }

  return (
    <div><NavPublik />
      <main className="mx-auto max-w-md px-4 py-14">
        <Kartu>
          <h1 className="text-xl font-extrabold text-emerald-950">Login Perangkat Desa</h1>
          <p className="mt-1 text-sm text-slate-500">Super Admin, Kades, Kadus, RW, dan RT masuk lewat gerbang ini.</p>
          <form onSubmit={submit} className="mt-5 space-y-4">
            {error && <ErrorBox pesan={error} />}
            <div><label className="label">Username</label><input className="input" value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" /></div>
            <div><label className="label">Password</label><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" /></div>
            <button className="btn w-full" disabled={loading}>{loading ? "Memeriksa…" : "Masuk Dashboard"}</button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-500">Warga? <Link href="/login-warga" className="font-semibold text-teal-700">Login Portal Warga</Link></p>
        </Kartu>
      </main>
    </div>
  );
}
