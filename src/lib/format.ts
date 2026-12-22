export const rupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

export const tanggal = (d: string | Date) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(new Date(d));

export const tanggalWaktu = (d: string | Date) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(d));

/** 3200000000000001 -> 320000000000**** (12 digit tampil, 4 disensor). */
export const sensorNik = (nik: string) => (nik.length >= 12 ? nik.slice(0, 12) + "****" : "****");

export const TAHUN_PBB = Array.from({ length: new Date().getFullYear() - 2019 + 1 }, (_, i) => 2019 + i);

export const NAMA_DESA = process.env.NEXT_PUBLIC_NAMA_DESA || "Desa Kasomalang Kulon";
export const KECAMATAN = process.env.NEXT_PUBLIC_KECAMATAN || "Kecamatan Kasomalang";
export const KABUPATEN = process.env.NEXT_PUBLIC_KABUPATEN || "Kabupaten Subang";

/** Link chat WhatsApp dari nomor 08../62.. dengan pesan awal opsional. */
export function linkWa(noWa: string, pesan?: string) {
  let d = String(noWa ?? "").replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  return `https://wa.me/${d}${pesan ? `?text=${encodeURIComponent(pesan)}` : ""}`;
}
