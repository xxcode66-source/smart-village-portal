"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** QR verifikasi surat: mengarah ke halaman publik /verifikasi/[kode]. */
export function QrVerifikasi({ kode, ukuran = 112 }: { kode: string; ukuran?: number }) {
  const [src, setSrc] = useState("");
  const [url, setUrl] = useState("");
  useEffect(() => {
    const u = `${window.location.origin}/verifikasi/${kode}`;
    setUrl(u);
    QRCode.toDataURL(u, { width: ukuran * 2, margin: 1 })
      .then(setSrc)
      .catch(() => setSrc(""));
  }, [kode, ukuran]);
  return (
    <span className="inline-flex flex-col items-center gap-1 text-center">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="QR verifikasi keaslian surat" width={ukuran} height={ukuran} className="rounded-lg border border-slate-200 bg-white" />
      ) : (
        <span className="grid place-items-center rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-400" style={{ width: ukuran, height: ukuran }}>
          QR…
        </span>
      )}
      <span className="max-w-36 text-[10px] leading-tight text-slate-500">
        Scan untuk verifikasi keaslian surat
        {url && <span className="mt-0.5 block font-mono break-all">{url.replace(/^https?:\/\//, "")}</span>}
      </span>
    </span>
  );
}
