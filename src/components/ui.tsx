"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { NAMA_DESA } from "@/lib/format";

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 font-extrabold text-white">SV</span>
      <span className="leading-tight">
        <span className="block font-extrabold text-emerald-950">Smart Village</span>
        <span className="block text-xs text-slate-500">{NAMA_DESA}</span>
      </span>
    </span>
  );
}

export function NavPublik() {
  return (
    <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/"><Logo /></Link>
        <nav className="flex items-center gap-2 text-sm font-semibold">
          <Link className="btn-ghost hidden sm:inline-flex" href="/login-admin">Perangkat Desa</Link>
          <Link className="btn" href="/login-warga">Portal Warga</Link>
        </nav>
      </div>
    </header>
  );
}

const MENU_ADMIN = [
  ["/admin", "Dashboard"], ["/admin/penduduk", "Penduduk"], ["/admin/pbb", "PBB"],
  ["/admin/surat", "Persuratan"], ["/admin/arsip", "E-Arsip"], ["/admin/jadwal", "Jadwal"], ["/admin/pengajuan", "Pengajuan Data"],
] as const;

export function ShellAdmin({ judul, children }: { judul: string; children: React.ReactNode }) {
  const router = useRouter();
  async function keluar() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login-admin");
  }
  return (
    <div className="min-h-screen lg:flex">
      <aside className="no-print bg-emerald-950 text-emerald-50 lg:min-h-screen lg:w-64 lg:shrink-0">
        <div className="flex items-center justify-between px-4 py-4 lg:block">
          <Link href="/admin" className="[&_span]:!text-emerald-50"><Logo /></Link>
          <button onClick={keluar} className="rounded-lg bg-emerald-900 px-3 py-1.5 text-xs font-semibold lg:mt-4">Keluar</button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible">
          {MENU_ADMIN.map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium hover:bg-emerald-900">{label}</Link>
          ))}
          <Link href="/" className="whitespace-nowrap rounded-lg px-3 py-2 text-sm text-emerald-300 hover:bg-emerald-900">← Portal Publik</Link>
        </nav>
      </aside>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <h1 className="no-print mb-5 text-2xl font-extrabold text-emerald-950">{judul}</h1>
        {children}
      </main>
    </div>
  );
}

export function ShellWarga({ judul, children }: { judul: string; children: React.ReactNode }) {
  const router = useRouter();
  async function keluar() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login-warga");
  }
  return (
    <div className="min-h-screen">
      <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link href="/warga/dashboard"><Logo /></Link>
          <button onClick={keluar} className="btn-ghost !py-1.5 text-xs">Keluar</button>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6">
        <h1 className="mb-5 text-2xl font-extrabold text-emerald-950">{judul}</h1>
        {children}
      </main>
    </div>
  );
}

export function Kartu({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.35 }} className="card">
      {children}
    </motion.div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const warna: Record<string, string> = {
    LUNAS: "bg-emerald-100 text-emerald-800", BELUM_BAYAR: "bg-red-100 text-red-700",
    SELESAI: "bg-emerald-100 text-emerald-800", DIPROSES: "bg-amber-100 text-amber-800",
    DIAJUKAN_WARGA: "bg-sky-100 text-sky-800", DRAFT: "bg-slate-200 text-slate-700",
    PENDING: "bg-amber-100 text-amber-800", DISETUJUI: "bg-emerald-100 text-emerald-800", DITOLAK: "bg-red-100 text-red-700",
    AKTIF: "bg-emerald-100 text-emerald-800", PINDAH: "bg-amber-100 text-amber-800", MENINGGAL: "bg-slate-200 text-slate-700",
  };
  return <span className={`badge ${warna[status] ?? "bg-slate-100 text-slate-700"}`}>{status.replaceAll("_", " ")}</span>;
}

export function Loading() {
  return <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />)}</div>;
}

export function ErrorBox({ pesan }: { pesan: string }) {
  return <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{pesan}</div>;
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Terjadi kesalahan.");
  return data as T;
}
