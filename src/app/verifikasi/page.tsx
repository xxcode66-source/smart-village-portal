"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Kartu } from "@/components/ui";
import { usePublik, HalamanPublik, KepalaHalaman } from "@/components/publik";

export default function VerifikasiManualPage() {
  const router = useRouter();
  const { konten } = usePublik();
  const [kode, setKode] = useState("");
  return (
    <HalamanPublik profil={konten?.profil}>
      <KepalaHalaman
        eyebrow="Verifikasi Surat" ikon="✅" judul="Cek Keaslian Surat"
        sub="Scan QR pada surat tercetak, atau masukkan kode verifikasi yang tercantum di bawah QR surat Anda."
      />
      <main className="mx-auto max-w-md px-4 py-8 sm:py-10">
        <Kartu>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (kode.trim()) router.push(`/verifikasi/${encodeURIComponent(kode.trim().toUpperCase())}`);
            }}
            className="grid gap-4"
          >
            <div>
              <label className="label">Kode Verifikasi Surat</label>
              <input className="input font-mono uppercase" value={kode}
                onChange={(e) => setKode(e.target.value.toUpperCase())} required />
            </div>
            <button className="btn !py-3.5">✅ Verifikasi Surat</button>
          </form>
        </Kartu>
      </main>
    </HalamanPublik>
  );
}
