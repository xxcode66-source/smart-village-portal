import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export type Role = "SUPER_ADMIN" | "KADES" | "KADUS" | "RW" | "RT";
export type Session =
  | { tipe: "admin"; userId: number; nama: string; role: Role; wilayahDusun: string | null; wilayahRw: string | null; wilayahRt: string | null }
  | { tipe: "warga"; nik: string; nama: string };

const COOKIE = "sv_session";
function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.includes("ganti-dengan")) {
    // Demo online data contoh (Vercel, tanpa database MySQL): akun dummy
    // memang publik, jadi secret demo cukup. Deployment data asli WAJIB
    // mengisi AUTH_SECRET sendiri — jalur MySQL tidak lewat sini.
    const demoOnline =
      process.env.SMART_VILLAGE_DEMO_ONLINE === "1" ||
      (process.env.VERCEL === "1" &&
        (!process.env.DATABASE_URL ||
          process.env.DATABASE_URL.startsWith("file:")));
    if (demoOnline)
      return new TextEncoder().encode("demo-online-secret-data-contoh-saja-0123456789");
    if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET wajib diganti di .env");
    return new TextEncoder().encode("dev-only-secret-jangan-dipakai-produksi-123456");
  }
  return new TextEncoder().encode(s);
}

export async function buatSesi(session: Session) {
  const token = await new SignJWT({ ...session })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(secret());
  const jar = await cookies();
  jar.set(COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 12, secure: process.env.NODE_ENV === "production" });
}

export async function hapusSesi() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function ambilSesi(): Promise<Session | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as Session;
  } catch {
    return null;
  }
}

export async function wajibAdmin(): Promise<Extract<Session, { tipe: "admin" }> | null> {
  const s = await ambilSesi();
  return s?.tipe === "admin" ? s : null;
}

export async function wajibWarga(): Promise<Extract<Session, { tipe: "warga" }> | null> {
  const s = await ambilSesi();
  return s?.tipe === "warga" ? s : null;
}
