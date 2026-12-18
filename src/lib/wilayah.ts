// Struktur wilayah Desa Kasomalang Kulon (info Bos, 17 Des 2026).
// Dusun 1: RW 1 (6 RT), RW 2 (6 RT)
// Dusun 2: RW 3 (4 RT), RW 6 (3 RT)
// Dusun 3: RW 4 (5 RT), RW 5 (2 RT), RW 7 (3 RT)
// Total: 3 dusun, 7 RW, 29 RT.
export const WILAYAH: Record<string, Record<string, number>> = {
  "Dusun 1": { "001": 6, "002": 6 },
  "Dusun 2": { "003": 4, "006": 3 },
  "Dusun 3": { "004": 5, "005": 2, "007": 3 },
};

export const DAFTAR_DUSUN = Object.keys(WILAYAH);

/** True bila kombinasi dusun/RW/RT ada di struktur desa. */
export function wilayahValid(dusun: string, rw: string, rt: string): boolean {
  const jumlahRt = WILAYAH[dusun]?.[rw];
  if (!jumlahRt) return false;
  const nomorRt = Number(rt);
  return Number.isInteger(nomorRt) && nomorRt >= 1 && nomorRt <= jumlahRt;
}
