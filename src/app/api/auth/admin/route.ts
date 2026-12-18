import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { buatSesi, type Role } from "@/lib/auth";
import { catatLog } from "@/lib/rbac";
import { batasi, resetBatas, responsTerlaluBanyak } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const { username, password } = await req.json().catch(() => ({}));
  if (!username || !password) return NextResponse.json({ error: "Username dan password wajib diisi." }, { status: 400 });
  const batas = batasi(req, "login-admin", String(username), { maksPerIp: 30, maksPerIdentifier: 10, jendelaMenit: 15 });
  if (!batas.boleh) return responsTerlaluBanyak(batas.tungguDetik);
  const user = await prisma.user.findUnique({ where: { username: String(username).trim() } });
  if (!user || !user.isActive || !(await bcrypt.compare(String(password), user.passwordHash))) {
    return NextResponse.json({ error: "Username atau password salah." }, { status: 401 });
  }
  // Di mode demo SQLite role tersimpan sebagai String; validasi tetap ketat.
  const roleValid: Role[] = ["SUPER_ADMIN", "KADES", "KADUS", "RW", "RT"];
  if (!roleValid.includes(user.role as Role)) {
    return NextResponse.json({ error: "Role akun tidak dikenal. Hubungi Super Admin." }, { status: 403 });
  }
  resetBatas(req, "login-admin", String(username));
  await buatSesi({ tipe: "admin", userId: user.id, nama: user.nama, role: user.role as Role, wilayahDusun: user.wilayahDusun, wilayahRw: user.wilayahRw, wilayahRt: user.wilayahRt });
  await catatLog(user.nama, "Login perangkat desa", "auth", user.role, user.id);
  return NextResponse.json({ ok: true, nama: user.nama, role: user.role });
}
