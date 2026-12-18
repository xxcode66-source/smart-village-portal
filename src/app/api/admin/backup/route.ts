import { NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";
import { wajibAdmin } from "@/lib/auth";
import { catatLog } from "@/lib/rbac";

const execFileAsync = promisify(execFile);

// 1-Klik Backup .sql — SUPER_ADMIN saja. Butuh mysqldump (ada di folder XAMPP/mysql/bin).
// Password diteruskan via env MYSQL_PWD, bukan argumen command line.
export async function GET() {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (admin.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Backup hanya untuk Super Admin." }, { status: 403 });

  if ((process.env.DATABASE_URL ?? "").startsWith("file:")) {
    return NextResponse.json(
      { error: "Mode demo (SQLite): backup .sql MySQL belum berlaku. Database demo ada di file prisma/demo.db — salin file itu saja. Backup .sql aktif setelah pindah ke XAMPP/MySQL." },
      { status: 400 },
    );
  }
  const url = new URL(process.env.DATABASE_URL ?? "");
  const db = url.pathname.replace(/^\//, "");
  const args = ["-h", url.hostname || "localhost", "-P", url.port || "3306", "-u", decodeURIComponent(url.username || "root"), "--single-transaction", db];
  try {
    const { stdout } = await execFileAsync("mysqldump", args, {
      env: { ...process.env, MYSQL_PWD: decodeURIComponent(url.password || "") },
      maxBuffer: 64 * 1024 * 1024,
    });
    await catatLog(admin.nama, "Backup database .sql", "backup", db, admin.userId);
    return new NextResponse(stdout, {
      headers: {
        "Content-Type": "application/sql",
        "Content-Disposition": `attachment; filename="backup-${db}-${new Date().toISOString().slice(0, 10)}.sql"`,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "mysqldump tidak ditemukan/gagal. Di Windows XAMPP, tambahkan C:\\xampp\\mysql\\bin ke PATH, atau export manual lewat phpMyAdmin." },
      { status: 500 },
    );
  }
}
