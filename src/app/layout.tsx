import type { Metadata, Viewport } from "next";
import "./globals.css";
import { NAMA_DESA } from "@/lib/format";

export const metadata: Metadata = {
  title: `Smart Village Portal — ${NAMA_DESA}`,
  description: "Sistem Informasi Manajemen & Pelayanan Desa Terintegrasi",
  // Bisa "Tambah ke layar utama" di HP Android seperti aplikasi.
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Smart Village", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#064e3b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
