"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { NAMA_DESA } from "@/lib/format";

export function Logo({ gelap = false }: { gelap?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-800 font-extrabold text-white shadow-sm">SV</span>
      <span className="leading-tight">
        <span className={`block font-extrabold ${gelap ? "text-white" : "text-emerald-950"}`}>Smart Village</span>
        <span className={`block text-xs ${gelap ? "text-emerald-200" : "text-slate-500"}`}>{NAMA_DESA}</span>
      </span>
    </span>
  );
}

// v13 navbar publik (Bos: "jelek banget") — dibenahi total:
// Desktop: 5 menu utama saja, sisanya masuk dropdown "Jelajahi",
// tanpa emoji berjejer, satu tombol Portal Warga yang jelas.
// HP: header ringkas (logo + Portal Warga + hamburger drawer
// berkelompok); chip menu geser yang dobel dengan bottom nav DIBUANG.
// Bottom nav HP tetap 5, tapi bersih tanpa tombol tengah raksasa.
const NAV_UTAMA = [
  ["/", "Beranda"], ["/layanan", "Layanan"], ["/marketplace", "Marketplace"],
  ["/ojek", "Ojek Desa"], ["/berita", "Berita"],
] as const;
const NAV_JELAJAHI = [
  ["/visi-misi", "Visi & Misi", "Arah dan tujuan pembangunan desa"],
  ["/struktur-organisasi", "Perangkat Desa", "Kepala desa sampai ketua RT"],
  ["/galeri", "Galeri Desa", "Foto kegiatan dan pembangunan"],
  ["/agenda", "Agenda Desa", "Musdes, posyandu, kerja bakti"],
  ["/cek-status", "Cek Status Pengajuan", "Pantau surat/laporan/order pakai kode tiket"],
  ["/login-driver", "Login Driver", "Masuk khusus driver ojek & antar desa"],
] as const;
const NAV_BAWAH = [
  ["/", "Beranda", "🏠"], ["/berita", "Berita", "📰"], ["/marketplace", "Toko", "🛍️"],
  ["/ojek", "Ojek", "🛵"], ["/layanan", "Layanan", "✉️"],
] as const;

export function NavPublik() {
  const pathname = usePathname();
  const [jelajahiBuka, setJelajahiBuka] = useState(false);
  const [drawerBuka, setDrawerBuka] = useState(false);
  const aktif = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const jelajahiAktif = NAV_JELAJAHI.some(([href]) => aktif(href));

  useEffect(() => { setJelajahiBuka(false); setDrawerBuka(false); }, [pathname]);
  useEffect(() => {
    if (!drawerBuka) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setDrawerBuka(false); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [drawerBuka]);

  const kelasMenu = (href: string) =>
    `relative rounded-full px-4 py-2 text-[15px] font-semibold transition ${
      aktif(href) ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:bg-teal-50 hover:text-teal-800"
    }`;

  return (
    <>
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/70 bg-white/92 shadow-[0_1px_12px_rgb(6_78_59/0.06)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" aria-label="Smart Village Portal — Beranda" className="shrink-0"><Logo /></Link>

          {/* Desktop: menu utama ramping + dropdown Jelajahi */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Menu utama">
            {NAV_UTAMA.map(([href, label]) => (
              <Link key={href} href={href} aria-current={aktif(href) ? "page" : undefined} className={kelasMenu(href)}>
                {label}
              </Link>
            ))}
            <div className="relative">
              <button type="button" aria-expanded={jelajahiBuka} aria-haspopup="true"
                onClick={() => setJelajahiBuka((v) => !v)}
                className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[15px] font-semibold transition ${
                  jelajahiAktif ? "bg-teal-700 text-white shadow-sm" : "text-slate-600 hover:bg-teal-50 hover:text-teal-800"
                }`}>
                Jelajahi
                <span aria-hidden className={`text-[10px] transition-transform ${jelajahiBuka ? "rotate-180" : ""}`}>▼</span>
              </button>
              {jelajahiBuka && (
                <>
                  <button type="button" aria-label="Tutup menu Jelajahi" className="fixed inset-0 z-10 cursor-default"
                    onClick={() => setJelajahiBuka(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                    {NAV_JELAJAHI.map(([href, label, sub]) => (
                      <Link key={href} href={href} aria-current={aktif(href) ? "page" : undefined}
                        className={`block rounded-xl px-3.5 py-2.5 transition hover:bg-teal-50 ${aktif(href) ? "bg-teal-50" : ""}`}>
                        <span className={`block text-sm font-bold ${aktif(href) ? "text-teal-800" : "text-emerald-950"}`}>{label}</span>
                        <span className="block text-xs text-slate-500">{sub}</span>
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </div>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link href="/login-admin"
              className="hidden rounded-full px-3.5 py-2 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-emerald-950 md:block">
              Perangkat Desa
            </Link>
            <Link href="/login-warga"
              className="rounded-full bg-gradient-to-r from-teal-700 to-emerald-800 px-4 py-2.5 text-sm font-bold whitespace-nowrap text-white shadow-sm transition hover:shadow-md active:scale-95 sm:px-5">
              Portal Warga
            </Link>
            {/* HP/tablet: hamburger */}
            <button type="button" aria-label={drawerBuka ? "Tutup menu" : "Buka menu"} aria-expanded={drawerBuka}
              onClick={() => setDrawerBuka((v) => !v)}
              className="flex h-11 w-11 items-center justify-center rounded-full text-emerald-950 ring-1 ring-slate-200 transition active:scale-95 lg:hidden">
              <span aria-hidden className="flex flex-col items-center gap-[5px]">
                <span className={`block h-0.5 w-5 rounded bg-current transition-transform ${drawerBuka ? "translate-y-[7px] rotate-45" : ""}`} />
                <span className={`block h-0.5 w-5 rounded bg-current transition-opacity ${drawerBuka ? "opacity-0" : ""}`} />
                <span className={`block h-0.5 w-5 rounded bg-current transition-transform ${drawerBuka ? "-translate-y-[7px] -rotate-45" : ""}`} />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* HP/tablet: drawer menu berkelompok */}
      {drawerBuka && (
        <div className="no-print fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu portal desa">
          <button type="button" aria-label="Tutup menu" className="absolute inset-0 bg-emerald-950/50 backdrop-blur-[2px]"
            onClick={() => setDrawerBuka(false)} />
          <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} transition={{ type: "spring", damping: 30, stiffness: 320 }}
            className="absolute top-0 right-0 flex h-full w-[86%] max-w-sm flex-col overflow-y-auto bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <Logo />
              <button type="button" aria-label="Tutup menu" onClick={() => setDrawerBuka(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 font-bold text-slate-700 active:scale-95">✕</button>
            </div>
            <nav className="flex-1 px-3 py-3" aria-label="Menu utama HP">
              <p className="px-2 pt-1 pb-1.5 text-[11px] font-extrabold tracking-widest text-slate-400 uppercase">Menu Utama</p>
              {NAV_UTAMA.map(([href, label]) => (
                <Link key={href} href={href} aria-current={aktif(href) ? "page" : undefined}
                  className={`flex min-h-12 items-center justify-between rounded-2xl px-3.5 py-3 text-[15px] font-bold transition active:scale-[0.98] ${
                    aktif(href) ? "bg-teal-700 text-white" : "text-emerald-950 hover:bg-teal-50"
                  }`}>
                  {label}<span aria-hidden className={aktif(href) ? "text-teal-200" : "text-slate-300"}>›</span>
                </Link>
              ))}
              <p className="px-2 pt-4 pb-1.5 text-[11px] font-extrabold tracking-widest text-slate-400 uppercase">Jelajahi Desa</p>
              {NAV_JELAJAHI.map(([href, label, sub]) => (
                <Link key={href} href={href} aria-current={aktif(href) ? "page" : undefined}
                  className={`block rounded-2xl px-3.5 py-2.5 transition active:scale-[0.98] ${aktif(href) ? "bg-teal-50" : "hover:bg-teal-50"}`}>
                  <span className={`block text-[15px] font-bold ${aktif(href) ? "text-teal-800" : "text-emerald-950"}`}>{label}</span>
                  <span className="block text-xs text-slate-500">{sub}</span>
                </Link>
              ))}
            </nav>
            <div className="space-y-2 border-t border-slate-100 p-4" style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}>
              <Link href="/login-warga" className="flex min-h-12 items-center justify-center rounded-2xl bg-gradient-to-r from-teal-700 to-emerald-800 px-5 py-3 font-bold text-white shadow-sm active:scale-[0.98]">
                Masuk Portal Warga
              </Link>
              <Link href="/login-admin" className="flex min-h-12 items-center justify-center rounded-2xl bg-slate-100 px-5 py-3 font-bold text-slate-700 active:scale-[0.98]">
                Perangkat Desa (RT/RW/Kadus/Admin)
              </Link>
            </div>
          </motion.aside>
        </div>
      )}

      {/* HP: bottom nav bersih, 5 menu */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 backdrop-blur lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }} aria-label="Menu bawah">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {NAV_BAWAH.map(([href, label, ikon]) => (
            <Link key={href} href={href} aria-current={aktif(href) ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold transition active:scale-95 ${aktif(href) ? "text-teal-700" : "text-slate-400"}`}>
              <span aria-hidden className={`flex h-7 w-12 items-center justify-center rounded-full text-base ${aktif(href) ? "bg-teal-100" : ""}`}>{ikon}</span>
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}

const MENU_ADMIN: { grup: string; item: [string, string, string][] }[] = [
  { grup: "Utama", item: [["/admin", "Dashboard", "▦"]] },
  {
    grup: "Data & Layanan",
    item: [
      ["/admin/penduduk", "Penduduk", "👥"], ["/admin/pendaftaran", "Pendaftaran Warga", "🪪"],
      ["/admin/pbb", "PBB & Setoran RT", "🧾"],
      ["/admin/surat", "Persuratan", "✉️"], ["/admin/pengajuan", "Pengajuan Data", "📝"],
      ["/admin/laporan", "Laporan Warga", "📣"], ["/admin/bansos", "Bansos", "🤝"],
      ["/admin/ojek", "Ojek & Antar Desa", "🛵"],
    ],
  },
  {
    grup: "Konten Publik",
    item: [
      ["/admin/konten", "Berita, Galeri & Toko", "📰"], ["/admin/struktur", "Struktur Organisasi", "🏛️"],
      ["/admin/jadwal", "Jadwal / Agenda", "🗓️"], ["/admin/arsip", "E-Arsip", "🗄️"],
    ],
  },
];

// Backend RT berbeda dari admin desa: hanya penduduk RT-nya, riwayat surat
// warganya, PBB masyarakatnya, pengajuan & laporan masyarakatnya.
// Tanpa E-Arsip, marketplace/konten, jadwal, dan galeri.
const HALAMAN_TERLARANG_RT = ["/admin/konten", "/admin/jadwal", "/admin/arsip", "/admin/ojek", "/admin/struktur"];

// ===== v7: backend RT/RW/Dusun = aplikasi HP Android =====
// Petugas wilayah (KADUS/RW/RT) hanya memakai HP, jadi shell-nya bukan
// sidebar desktop: app bar di atas, konten satu kolom seukuran layar HP
// (walau dibuka di laptop tetap kolom HP di tengah), navigasi bawah ala
// Android (Beranda/Warga/PBB/Surat/Lainnya), dan menu sisanya di bottom
// sheet "Lainnya". Admin desa (SUPER_ADMIN/KADES) tetap sidebar lebar.
const ROLE_WILAYAH = ["KADUS", "RW", "RT"];
const LABEL_ROLE: Record<string, string> = {
  SUPER_ADMIN: "Super Admin", KADES: "Kepala Desa",
  KADUS: "Kepala Dusun", RW: "Ketua RW", RT: "Ketua RT",
};
const NAV_HP = [
  ["/admin", "Beranda", "🏠"], ["/admin/penduduk", "Warga", "👥"],
  ["/admin/pbb", "PBB", "🧾"], ["/admin/surat", "Surat", "✉️"],
] as const;

type SesiAdmin = {
  nama: string; role: string;
  wilayahDusun: string | null; wilayahRw: string | null; wilayahRt: string | null;
};

export function ShellAdmin({ judul, children }: { judul: string; children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [sesi, setSesi] = useState<SesiAdmin | null | undefined>(undefined);
  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json())
      .then((d) => setSesi(d?.sesi?.tipe === "admin" ? d.sesi : null))
      .catch(() => setSesi(null));
  }, []);
  useEffect(() => { setSheet(false); }, [pathname]);
  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSheet(false); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [sheet]);

  const role = sesi?.role ?? "";
  const rt = role === "RT";
  const petugasWilayah = ROLE_WILAYAH.includes(role);
  useEffect(() => {
    if (rt && HALAMAN_TERLARANG_RT.some((h) => pathname.startsWith(h))) router.replace("/admin");
  }, [rt, pathname, router]);

  async function keluar() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login-admin");
  }
  const aktif = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  // Role belum diketahui: jangan tampilkan sidebar lalu berubah jadi HP.
  if (sesi === undefined) {
    return (
      <div className="grid min-h-screen place-items-center">
        <p className="animate-pulse text-sm font-semibold text-slate-500">Memuat…</p>
      </div>
    );
  }

  if (petugasWilayah && sesi) {
    const wilayah = [
      sesi.wilayahDusun,
      sesi.wilayahRw ? `RW ${sesi.wilayahRw}` : null,
      sesi.wilayahRt ? `RT ${sesi.wilayahRt}` : null,
    ].filter(Boolean).join(" · ");
    const menuSheet: [string, string, string][] = [
      ["/admin/pendaftaran", "Pendaftaran Warga", "🪪"],
      ["/admin/pengajuan", "Pengajuan Warga", "📝"],
      ["/admin/laporan", "Laporan Warga", "📣"],
      ["/admin/bansos", "Bansos Wilayah Saya", "🤝"],
      ...(rt ? [] : ([
        ["/admin/ojek", "Ojek & Antar Desa", "🛵"],
        ["/admin/konten", "Berita, Galeri & Toko", "📰"],
        ["/admin/struktur", "Struktur Organisasi", "🏛️"],
        ["/admin/jadwal", "Jadwal / Agenda", "🗓️"],
        ["/admin/arsip", "E-Arsip", "🗄️"],
      ] as [string, string, string][])),
    ];
    const lainnyaAktif = sheet || menuSheet.some(([href]) => aktif(href));
    return (
      <div className="min-h-screen bg-slate-200/70 sm:py-0">
        <div className="shell-hp relative mx-auto min-h-screen w-full max-w-[430px] bg-slate-50 shadow-2xl ring-1 ring-slate-900/10">
          {/* App bar ala Android */}
          <header className="no-print sticky top-0 z-30 bg-gradient-to-r from-emerald-950 via-teal-900 to-teal-800 text-white shadow-md"
            style={{ paddingTop: "env(safe-area-inset-top)" }}>
            <div className="flex items-center gap-3 px-4 py-3">
              <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-sm font-extrabold ring-1 ring-white/25">SV</span>
              <div className="min-w-0 flex-1 leading-tight">
                <h1 className="truncate text-[17px] font-extrabold">{judul}</h1>
                <p className="truncate text-xs text-emerald-200">
                  {sesi.nama} · {LABEL_ROLE[role] ?? role}{wilayah ? ` · ${wilayah}` : ""}
                </p>
              </div>
              <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500 text-base font-extrabold text-white ring-2 ring-white/40">
                {sesi.nama.trim().charAt(0).toUpperCase() || "?"}
              </span>
            </div>
          </header>

          <main className="px-4 pt-4 pb-28">{children}</main>

          {/* Bottom sheet "Lainnya" */}
          {sheet && (
            <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/50" role="dialog" aria-modal="true" aria-label="Menu lainnya"
              onClick={() => setSheet(false)}>
              <div className="w-full max-w-[430px] rounded-t-3xl bg-white px-4 pt-2 pb-6 shadow-2xl"
                style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
                onClick={(e) => e.stopPropagation()}>
                <div aria-hidden className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-300" />
                <div className="mb-2 flex items-center gap-3 px-1">
                  <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-700 text-lg font-extrabold text-white">
                    {sesi.nama.trim().charAt(0).toUpperCase() || "?"}
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="truncate font-extrabold text-emerald-950">{sesi.nama}</p>
                    <p className="truncate text-xs text-slate-500">{LABEL_ROLE[role] ?? role}{wilayah ? ` · ${wilayah}` : ""} · {NAMA_DESA}</p>
                  </div>
                </div>
                <nav className="divide-y divide-slate-100">
                  {menuSheet.map(([href, label, ikon]) => (
                    <Link key={href} href={href} aria-current={aktif(href) ? "page" : undefined}
                      className={`flex min-h-14 items-center gap-3.5 rounded-xl px-2 text-[15px] font-semibold transition active:bg-teal-50 ${aktif(href) ? "text-teal-800" : "text-slate-700"}`}>
                      <span aria-hidden className={`flex h-10 w-10 items-center justify-center rounded-2xl text-lg ${aktif(href) ? "bg-teal-100" : "bg-slate-100"}`}>{ikon}</span>
                      <span className="flex-1">{label}</span>
                      <span aria-hidden className="text-slate-300">›</span>
                    </Link>
                  ))}
                  <Link href="/" className="flex min-h-14 items-center gap-3.5 rounded-xl px-2 text-[15px] font-semibold text-slate-700 transition active:bg-teal-50">
                    <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-lg">🌐</span>
                    <span className="flex-1">Lihat Portal Publik</span>
                    <span aria-hidden className="text-slate-300">›</span>
                  </Link>
                  <button type="button" onClick={keluar}
                    className="flex min-h-14 w-full items-center gap-3.5 rounded-xl px-2 text-left text-[15px] font-semibold text-red-600 transition active:bg-red-50">
                    <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-2xl bg-red-50 text-lg">⏻</span>
                    <span className="flex-1">Keluar</span>
                  </button>
                </nav>
              </div>
            </div>
          )}

          {/* Navigasi bawah ala Android */}
          <nav className="no-print fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[430px] border-t border-slate-200 bg-white/95 shadow-[0_-4px_20px_rgb(0_0_0/0.06)] backdrop-blur"
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }} aria-label="Menu utama petugas wilayah">
            <div className="grid grid-cols-5">
              {NAV_HP.map(([href, label, ikon]) => (
                <Link key={href} href={href} aria-current={aktif(href) ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold transition active:scale-95 ${aktif(href) ? "text-teal-800" : "text-slate-400"}`}>
                  <span aria-hidden className={`flex h-8 w-14 items-center justify-center rounded-full text-lg ${aktif(href) ? "bg-teal-100" : ""}`}>{ikon}</span>
                  {label}
                </Link>
              ))}
              <button type="button" onClick={() => setSheet(true)} aria-haspopup="dialog" aria-expanded={sheet}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold transition active:scale-95 ${lainnyaAktif ? "text-teal-800" : "text-slate-400"}`}>
                <span aria-hidden className={`flex h-8 w-14 items-center justify-center rounded-full text-lg ${lainnyaAktif ? "bg-teal-100" : ""}`}>☰</span>
                Lainnya
              </button>
            </div>
          </nav>
        </div>
      </div>
    );
  }

  // Admin desa (SUPER_ADMIN/KADES): sidebar lebar seperti semula.
  return (
    <div className="min-h-screen lg:flex">
      <aside className="no-print flex flex-col bg-gradient-to-b from-emerald-950 to-teal-950 text-emerald-50 lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:shrink-0">
        <div className="px-5 pt-5 pb-4">
          <Link href="/admin"><Logo gelap /></Link>
          <p className="mt-3 text-xs leading-relaxed text-emerald-200/80">Backend perangkat desa — data terfilter wilayah akses akun Anda.</p>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-y-auto lg:overflow-x-visible">
          {MENU_ADMIN.map(({ grup, item }) => (
            <div key={grup} className="flex gap-1 lg:block">
              <p className="hidden px-3 pt-4 pb-1.5 text-[11px] font-bold tracking-widest text-emerald-300/70 uppercase lg:block">{grup}</p>
              {item.map(([href, label, ikon]) => (
                <Link
                  key={href} href={href}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap transition lg:mb-0.5 ${
                    aktif(href) ? "bg-white text-emerald-950 shadow-sm" : "text-emerald-50 hover:bg-emerald-900/80"
                  }`}
                >
                  <span aria-hidden>{ikon}</span>{label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        {/* Keluar + portal publik selalu di paling bawah sidebar */}
        <div className="hidden border-t border-emerald-800/70 p-4 lg:block">
          <Link href="/" className="mb-2 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-emerald-200 transition hover:bg-emerald-900/80">
            <span aria-hidden>🌐</span>Lihat Portal Publik
          </Link>
          <button onClick={keluar} className="flex w-full items-center gap-2.5 rounded-xl bg-red-500/15 px-3 py-2.5 text-sm font-semibold text-red-200 transition hover:bg-red-500/25">
            <span aria-hidden>⏻</span>Keluar
          </button>
        </div>
        <div className="flex gap-2 px-3 pb-3 lg:hidden">
          <Link href="/" className="rounded-lg bg-emerald-900 px-3 py-1.5 text-xs font-semibold">🌐 Portal Publik</Link>
          <button onClick={keluar} className="rounded-lg bg-red-500/20 px-3 py-1.5 text-xs font-semibold text-red-100">⏻ Keluar</button>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        <h1 className="no-print mb-5 text-2xl font-extrabold tracking-tight text-emerald-950">{judul}</h1>
        {children}
      </main>
    </div>
  );
}

export const MENU_WARGA = [
  ["beranda", "Beranda", "🏠"], ["pbb", "PBB", "🧾"], ["surat", "Surat", "✉️"],
  ["ojek", "Ojek", "🛵"], ["toko", "Toko", "🛍️"], ["laporan", "Laporan", "📣"], ["akun", "Akun", "👤"],
] as const;

export function ShellWarga({
  judul, children, tab, onTab,
}: {
  judul: string; children: React.ReactNode; tab?: string; onTab?: (t: string) => void;
}) {
  const router = useRouter();
  async function keluar() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login-warga");
  }
  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50/70 via-slate-50 to-slate-50">
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link href="/warga/dashboard"><Logo /></Link>
          <div className="flex items-center gap-2">
            <Link href="/" className="btn-ghost hidden !px-3 !py-1.5 text-xs sm:inline-flex">Portal Publik</Link>
            <button onClick={keluar} className="btn-ghost !px-3 !py-1.5 text-xs">Keluar</button>
          </div>
        </div>
        {/* Desktop: menu atas */}
        {onTab && (
          <nav className="mx-auto hidden max-w-4xl gap-1 px-4 pb-3 md:flex">
            {MENU_WARGA.map(([id, label, ikon]) => (
              <button
                key={id} onClick={() => onTab(id)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${tab === id ? "bg-teal-700 text-white shadow-sm" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-teal-50"}`}
              >
                <span aria-hidden className="mr-1.5">{ikon}</span>{label}
              </button>
            ))}
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-4xl px-4 py-5 pb-28 md:pb-10">
        <h1 className="mb-4 text-[22px] font-extrabold tracking-tight text-emerald-950 sm:text-2xl">{judul}</h1>
        {children}
      </main>
      {/* HP: menu bawah ala aplikasi Android */}
      {onTab && (
        <nav
          className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          aria-label="Menu utama warga"
        >
          <div className="mx-auto grid max-w-md grid-cols-7">
            {MENU_WARGA.map(([id, label, ikon]) => (
              <button
                key={id} onClick={() => onTab(id)}
                className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold transition active:scale-95 ${tab === id ? "text-teal-700" : "text-slate-400"}`}
              >
                <span aria-hidden className={`flex h-7 w-12 items-center justify-center rounded-full text-base ${tab === id ? "bg-teal-100" : ""}`}>{ikon}</span>
                {label}
              </button>
            ))}
          </div>
        </nav>
      )}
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
    PERLU_PERBAIKAN: "bg-orange-100 text-orange-800",
    PENDING: "bg-amber-100 text-amber-800", DISETUJUI: "bg-emerald-100 text-emerald-800", DITOLAK: "bg-red-100 text-red-700",
    AKTIF: "bg-emerald-100 text-emerald-800", PINDAH: "bg-amber-100 text-amber-800", MENINGGAL: "bg-slate-200 text-slate-700",
    MENUNGGU_RT: "bg-sky-100 text-sky-800", MENUNGGU_DESA: "bg-amber-100 text-amber-800",
    BARU: "bg-sky-100 text-sky-800",
    MENUNGGU: "bg-amber-100 text-amber-800", NONAKTIF: "bg-slate-200 text-slate-700",
    MENUNGGU_TOKO: "bg-amber-100 text-amber-800", MENCARI_DRIVER: "bg-sky-100 text-sky-800", DIAMBIL: "bg-violet-100 text-violet-800",
    DIANTAR: "bg-amber-100 text-amber-800", BATAL: "bg-red-100 text-red-700",
  };
  const label: Record<string, string> = {
    MENUNGGU_RT: "MENUNGGU RT", MENUNGGU_DESA: "MENUNGGU DESA", DIAJUKAN_WARGA: "DIAJUKAN WARGA",
    PERLU_PERBAIKAN: "PERLU PERBAIKAN", MENUNGGU_TOKO: "MENUNGGU TOKO SIAP", MENCARI_DRIVER: "MENCARI DRIVER",
  };
  return <span className={`badge ${warna[status] ?? "bg-slate-100 text-slate-700"}`}>{label[status] ?? status.replaceAll("_", " ")}</span>;
}

export function Loading() {
  return <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />)}</div>;
}

export function ErrorBox({ pesan }: { pesan: string }) {
  return <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{pesan}</div>;
}

export function PesanSukses({ pesan }: { pesan: string }) {
  if (!pesan) return null;
  return <p className="mb-4 rounded-2xl border border-teal-200 bg-teal-50 p-3.5 text-sm text-teal-900">{pesan}</p>;
}

/** Kompres foto dari HP jadi data URL JPEG kecil (bukti PBB / produk / galeri). */
export async function fotoKeDataUrl(file: File, maksSisi = 1000, kualitas = 0.72): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const skala = Math.min(1, maksSisi / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * skala);
  canvas.height = Math.round(bitmap.height * skala);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung kompres foto.");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", kualitas);
}

const GRADIEN = [
  "from-teal-600 to-emerald-800", "from-amber-500 to-orange-700", "from-sky-600 to-blue-800",
  "from-emerald-500 to-teal-700", "from-rose-500 to-red-700", "from-violet-600 to-purple-800",
];

/** Gambar konten; bila belum ada foto asli, tampil tile gradien berlabel (bukan foto palsu). */
export function GambarKonten({ src, judul, kategori, tinggi = "h-40" }: { src?: string | null; judul: string; kategori?: string; tinggi?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={judul} className={`${tinggi} w-full rounded-xl object-cover`} loading="lazy" />;
  }
  const idx = Math.abs([...judul].reduce((a, c) => a + c.charCodeAt(0), 0)) % GRADIEN.length;
  return (
    <div className={`${tinggi} flex w-full flex-col items-center justify-center gap-1 rounded-xl bg-gradient-to-br ${GRADIEN[idx]} p-4 text-center text-white`}>
      <span className="text-2xl" aria-hidden>🏡</span>
      <span className="text-sm font-bold">{kategori || "Desa Kasomalang Kulon"}</span>
      <span className="text-[11px] text-white/80">Foto menyusul dari admin desa</span>
    </div>
  );
}

/**
 * Modal gambar layar penuh yang bisa di-zoom: tombol +/−, klik gambar
 * untuk zoom 2x / kembali, geser (scroll) saat ter-zoom, Esc / klik
 * latar untuk tutup. Dipakai marketplace, galeri, dan bukti PBB.
 */
export function ModalGambarZoom({
  src, judul, kategori, keterangan, onClose,
}: {
  src?: string | null; judul: string; kategori?: string; keterangan?: string; onClose: () => void;
}) {
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(4, +(z + 0.5).toFixed(2)));
      if (e.key === "-") setZoom((z) => Math.max(1, +(z - 0.5).toFixed(2)));
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-black/90 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={judul}
      onClick={onClose}>
      <div className="flex items-center gap-2 px-4 py-3 text-white" onClick={(e) => e.stopPropagation()}>
        <p className="min-w-0 flex-1 truncate font-bold">{judul}</p>
        <button type="button" aria-label="Perkecil gambar" disabled={zoom <= 1}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-xl font-bold transition active:scale-95 disabled:opacity-40"
          onClick={() => setZoom((z) => Math.max(1, +(z - 0.5).toFixed(2)))}>−</button>
        <span className="w-14 text-center text-sm font-bold">{Math.round(zoom * 100)}%</span>
        <button type="button" aria-label="Perbesar gambar" disabled={zoom >= 4}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-xl font-bold transition active:scale-95 disabled:opacity-40"
          onClick={() => setZoom((z) => Math.min(4, +(z + 0.5).toFixed(2)))}>+</button>
        <button type="button" className="rounded-full bg-white/15 px-3.5 py-2 text-sm font-bold transition active:scale-95"
          onClick={() => setZoom(1)}>Reset</button>
        <button type="button" aria-label="Tutup gambar" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-lg font-bold text-slate-900 transition active:scale-95"
          onClick={onClose}>✕</button>
      </div>
      <div className="flex-1 overflow-auto px-4 pb-4" onClick={(e) => e.stopPropagation()}>
        <div
          className={`mx-auto w-full max-w-4xl transition-transform duration-200 ${zoom > 1 ? "cursor-zoom-out" : "cursor-zoom-in"}`}
          style={{ transform: `scale(${zoom})`, transformOrigin: "top center" }}
          onClick={() => setZoom((z) => (z > 1 ? 1 : 2))}
          title={zoom > 1 ? "Klik untuk kembali normal" : "Klik untuk zoom 2x"}
        >
          <GambarKonten src={src} judul={judul} kategori={kategori} tinggi="h-[62vh]" />
        </div>
        {keterangan && <p className="mx-auto mt-4 max-w-4xl text-center text-sm text-white/80">{keterangan}</p>}
        <p className="mt-2 text-center text-xs text-white/50">Klik gambar untuk zoom · tombol +/− untuk atur besar · geser layar untuk melihat bagian lain saat ter-zoom</p>
      </div>
    </div>
  );
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Terjadi kesalahan.");
  return data as T;
}
