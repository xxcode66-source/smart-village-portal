"use client";
import { useEffect, useRef, useState } from "react";

/* eslint-disable @typescript-eslint/no-explicit-any */

// v13 maps: Leaflet + ubin OpenStreetMap (gratis, tanpa API key).
// Leaflet dimuat dari CDN saat komponen dipakai; bila CDN gagal,
// tombol lokasi + input koordinat manual tetap jalan. Navigasi
// belokan demi belokan diserahkan ke Google Maps (tombol di bawah),
// portal tidak bikin routing sendiri.

export type Pin = { lat: number; lng: number } | null;

// Pusat awal peta: area Kasomalang, Subang (perkiraan wilayah desa).
// Pin tetap wajib digeser/dikonfirmasi pengguna — ini bukan titik pasti.
const PUSAT_AWAL: [number, number] = [-6.72, 107.82];

let janjiLeaflet: Promise<any> | null = null;
function muatLeaflet(): Promise<any> {
  if ((window as any).L) return Promise.resolve((window as any).L);
  if (janjiLeaflet) return janjiLeaflet;
  janjiLeaflet = new Promise((resolve, reject) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(css);
    const js = document.createElement("script");
    js.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    js.onload = () => resolve((window as any).L);
    js.onerror = () => reject(new Error("Leaflet gagal dimuat"));
    document.head.appendChild(js);
  });
  return janjiLeaflet;
}

export function linkGoogleMaps(pin: Pin, label?: string) {
  if (!pin) return null;
  return `https://www.google.com/maps/search/?api=1&query=${pin.lat},${pin.lng}${label ? `&query_place_id=` : ""}`;
}
export function linkRuteGoogleMaps(dari: Pin, ke: Pin) {
  if (!dari || !ke) return null;
  return `https://www.google.com/maps/dir/?api=1&origin=${dari.lat},${dari.lng}&destination=${ke.lat},${ke.lng}&travelmode=driving`;
}

/**
 * Peta satu pin. editable: klik peta / geser pin untuk memilih titik,
 * plus tombol "Pakai Lokasi Saya". Tidak editable: hanya menampilkan.
 */
export function PetaPin({
  pin, onPin, editable = false, label = "Titik di peta", tinggi = "h-56",
}: {
  pin: Pin; onPin?: (pin: Pin) => void; editable?: boolean; label?: string; tinggi?: string;
}) {
  const wadahRef = useRef<HTMLDivElement>(null);
  const petaRef = useRef<any>(null);
  const penandaRef = useRef<any>(null);
  const onPinRef = useRef(onPin);
  onPinRef.current = onPin;
  const [gagal, setGagal] = useState(false);
  const [mencariLokasi, setMencariLokasi] = useState(false);
  const [pesanLokasi, setPesanLokasi] = useState("");

  useEffect(() => {
    let batal = false;
    muatLeaflet()
      .then((L) => {
        if (batal || !wadahRef.current || petaRef.current) return;
        const peta = L.map(wadahRef.current, { scrollWheelZoom: false })
          .setView(pin ? [pin.lat, pin.lng] : PUSAT_AWAL, pin ? 16 : 13);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(peta);
        if (pin) {
          penandaRef.current = L.marker([pin.lat, pin.lng], { draggable: editable }).addTo(peta);
          penandaRef.current.on("dragend", () => {
            const pos = penandaRef.current.getLatLng();
            onPinRef.current?.({ lat: pos.lat, lng: pos.lng });
          });
        }
        if (editable) {
          peta.on("click", (e: any) => {
            const baru = { lat: e.latlng.lat, lng: e.latlng.lng };
            if (penandaRef.current) penandaRef.current.setLatLng([baru.lat, baru.lng]);
            else {
              penandaRef.current = L.marker([baru.lat, baru.lng], { draggable: true }).addTo(peta);
              penandaRef.current.on("dragend", () => {
                const pos = penandaRef.current.getLatLng();
                onPinRef.current?.({ lat: pos.lat, lng: pos.lng });
              });
            }
            onPinRef.current?.(baru);
          });
        }
        petaRef.current = peta;
        setTimeout(() => peta.invalidateSize(), 150);
      })
      .catch(() => setGagal(true));
    return () => { batal = true; };
    // Peta dibuat sekali; perubahan pin ditangani efek di bawah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const L = (window as any).L;
    if (!petaRef.current || !L || !pin) return;
    if (penandaRef.current) penandaRef.current.setLatLng([pin.lat, pin.lng]);
    else {
      penandaRef.current = L.marker([pin.lat, pin.lng], { draggable: editable }).addTo(petaRef.current);
      penandaRef.current.on("dragend", () => {
        const pos = penandaRef.current.getLatLng();
        onPinRef.current?.({ lat: pos.lat, lng: pos.lng });
      });
    }
    petaRef.current.setView([pin.lat, pin.lng], Math.max(petaRef.current.getZoom(), 15));
  }, [pin, editable]);

  function pakaiLokasiSaya() {
    if (!navigator.geolocation) {
      setPesanLokasi("Browser ini tidak mendukung lokasi. Geser pin manual di peta.");
      return;
    }
    setMencariLokasi(true);
    setPesanLokasi("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMencariLokasi(false);
        onPinRef.current?.({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setPesanLokasi("Pin dipindah ke lokasi Anda — geser sedikit bila belum pas di depan rumah/toko.");
      },
      () => {
        setMencariLokasi(false);
        setPesanLokasi("Izin lokasi ditolak/gagal. Geser pin manual di peta saja.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl ring-1 ring-slate-200">
        <div ref={wadahRef} className={`${tinggi} w-full bg-slate-100`} role="img" aria-label={label} />
        {gagal && (
          <p className="absolute inset-0 flex items-center justify-center bg-slate-100 p-4 text-center text-sm text-slate-500">
            Peta gagal dimuat (internet/CDN). {editable ? "Pakai tombol lokasi di bawah atau lewati pin — alamat teks + patokan tetap yang utama." : ""}
          </p>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {editable && (
          <button type="button" onClick={pakaiLokasiSaya} disabled={mencariLokasi}
            className="min-h-11 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-extrabold text-white transition active:scale-95 disabled:opacity-50">
            {mencariLokasi ? "Mencari lokasi…" : "📍 Pakai Lokasi Saya"}
          </button>
        )}
        {pin && (
          <a href={linkGoogleMaps(pin)!} target="_blank" rel="noreferrer"
            className="inline-flex min-h-11 items-center rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-teal-800 ring-1 ring-teal-200 transition active:scale-95">
            🧭 Buka di Google Maps
          </a>
        )}
        <span className="text-xs text-slate-400">
          {pin
            ? `Pin: ${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}${editable ? " · klik peta / geser pin untuk membetulkan" : ""}`
            : editable ? "Belum ada pin — klik peta atau pakai lokasi saya (opsional, alamat teks tetap wajib)." : "Belum ada pin."}
        </span>
      </div>
      {pesanLokasi && <p className="mt-1.5 text-xs font-semibold text-teal-800">{pesanLokasi}</p>}
    </div>
  );
}

/** Peta dua pin (ambil & antar) untuk driver/pembeli + tombol rute. */
export function PetaDuaPin({
  pinAmbil, pinAntar, labelAmbil = "Titik ambil", labelAntar = "Titik antar",
}: {
  pinAmbil: Pin; pinAntar: Pin; labelAmbil?: string; labelAntar?: string;
}) {
  const wadahRef = useRef<HTMLDivElement>(null);
  const [gagal, setGagal] = useState(false);
  useEffect(() => {
    let batal = false;
    let peta: any = null;
    muatLeaflet()
      .then((L) => {
        if (batal || !wadahRef.current) return;
        peta = L.map(wadahRef.current, { scrollWheelZoom: false });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(peta);
        const titik: [number, number][] = [];
        if (pinAmbil) {
          L.marker([pinAmbil.lat, pinAmbil.lng]).addTo(peta).bindPopup(`🏪 ${labelAmbil}`);
          titik.push([pinAmbil.lat, pinAmbil.lng]);
        }
        if (pinAntar) {
          L.marker([pinAntar.lat, pinAntar.lng]).addTo(peta).bindPopup(`🏠 ${labelAntar}`);
          titik.push([pinAntar.lat, pinAntar.lng]);
        }
        if (titik.length === 2) {
          L.polyline(titik, { color: "#0f766e", weight: 3, dashArray: "6 6" }).addTo(peta);
          peta.fitBounds(titik, { padding: [36, 36] });
        } else if (titik.length === 1) peta.setView(titik[0], 16);
        else peta.setView(PUSAT_AWAL, 13);
        setTimeout(() => peta.invalidateSize(), 150);
      })
      .catch(() => setGagal(true));
    return () => { batal = true; peta?.remove(); };
  }, [pinAmbil, pinAntar, labelAmbil, labelAntar]);

  const rute = linkRuteGoogleMaps(pinAmbil, pinAntar);
  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl ring-1 ring-slate-200">
        <div ref={wadahRef} className="h-64 w-full bg-slate-100" role="img" aria-label="Peta titik ambil dan titik antar" />
        {gagal && (
          <p className="absolute inset-0 flex items-center justify-center bg-slate-100 p-4 text-center text-sm text-slate-500">
            Peta gagal dimuat. Pakai tombol Google Maps di bawah.
          </p>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {rute && (
          <a href={rute} target="_blank" rel="noreferrer"
            className="inline-flex min-h-11 items-center rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-extrabold text-white transition active:scale-95">
            🧭 Rute Ambil → Antar di Google Maps
          </a>
        )}
        {pinAmbil && (
          <a href={linkGoogleMaps(pinAmbil)!} target="_blank" rel="noreferrer"
            className="inline-flex min-h-11 items-center rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-teal-800 ring-1 ring-teal-200 transition active:scale-95">
            🏪 {labelAmbil}
          </a>
        )}
        {pinAntar && (
          <a href={linkGoogleMaps(pinAntar)!} target="_blank" rel="noreferrer"
            className="inline-flex min-h-11 items-center rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-teal-800 ring-1 ring-teal-200 transition active:scale-95">
            🏠 {labelAntar}
          </a>
        )}
      </div>
      <p className="mt-1.5 text-xs text-slate-400">
        Garis putus-putus hanya penanda arah, bukan rute jalan — arahan belokan pakai Google Maps.
      </p>
    </div>
  );
}
