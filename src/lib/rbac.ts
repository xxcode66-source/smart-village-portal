import type { Session } from "./auth";
import { prisma } from "./prisma";

type Admin = Extract<Session, { tipe: "admin" }>;

/**
 * Filter wilayah di SERVER (bukan cuma UI).
 * SUPER_ADMIN & KADES: semua. KADUS: dusunnya. RW: dusun+RW. RT: dusun+RW+RT.
 * Field wilayah yang kosong pada akun terbatas = tidak cocok dengan apa pun
 * (fail-closed), supaya akun RT tanpa wilayah tidak bocor jadi akses penuh.
 */
export function filterWilayah(admin: Admin): { dusun?: string; rw?: string; rt?: string } {
  if (admin.role === "SUPER_ADMIN" || admin.role === "KADES") return {};
  if (admin.role === "KADUS") return { dusun: admin.wilayahDusun ?? "__tidak_ada__" };
  if (admin.role === "RW") return { dusun: admin.wilayahDusun ?? "__tidak_ada__", rw: admin.wilayahRw ?? "__tidak_ada__" };
  return {
    dusun: admin.wilayahDusun ?? "__tidak_ada__",
    rw: admin.wilayahRw ?? "__tidak_ada__",
    rt: admin.wilayahRt ?? "__tidak_ada__",
  };
}

export function dalamWilayah(admin: Admin, p: { dusun: string; rw: string; rt: string }) {
  const f = filterWilayah(admin);
  if (f.dusun && f.dusun !== p.dusun) return false;
  if (f.rw && f.rw !== p.rw) return false;
  if (f.rt && f.rt !== p.rt) return false;
  return true;
}

export async function catatLog(aktor: string, aksi: string, modul: string, detail?: string, userId?: number) {
  try {
    await prisma.activityLog.create({ data: { aktor, aksi, modul, detail: detail ?? null, userId: userId ?? null } });
  } catch {
    // Audit log tidak boleh menggagalkan operasi utama.
  }
}
