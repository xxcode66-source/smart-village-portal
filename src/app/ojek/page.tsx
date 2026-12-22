"use client";
import { usePublik, HalamanPublik, KepalaHalaman } from "@/components/publik";
import { PanelOjek } from "@/components/ojek";
import { NAMA_DESA } from "@/lib/format";

export default function OjekPage() {
  const { konten } = usePublik();
  return (
    <HalamanPublik profil={konten?.profil}>
      <KepalaHalaman
        eyebrow="Ekonomi & Layanan Warga" ikon="🛵" judul="Ojek & Antar Desa"
        sub={`Antar orang, antar barang, atau titip belanja — drivernya warga ${NAMA_DESA} sendiri yang sudah di-acc admin desa. Tarif tetap per zona, bayar langsung ke driver.`}
      />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
        <PanelOjek />
      </main>
    </HalamanPublik>
  );
}
