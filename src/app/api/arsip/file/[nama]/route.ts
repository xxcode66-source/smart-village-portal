import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { wajibAdmin } from "@/lib/auth";

const TIPE: Record<string, string> = {
  ".pdf": "application/pdf", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".doc": "application/msword", ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel", ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

export async function GET(_req: Request, { params }: { params: Promise<{ nama: string }> }) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (admin.role === "RT") return NextResponse.json({ error: "Backend RT tidak mengakses E-Arsip desa." }, { status: 403 });
  const { nama } = await params;
  const aman = path.basename(decodeURIComponent(nama));
  try {
    const isi = await readFile(path.join(process.cwd(), "private-uploads", aman));
    return new NextResponse(new Uint8Array(isi), {
      headers: { "Content-Type": TIPE[path.extname(aman).toLowerCase()] ?? "application/octet-stream", "Content-Disposition": `inline; filename="${aman}"` },
    });
  } catch {
    return NextResponse.json({ error: "File tidak ditemukan." }, { status: 404 });
  }
}
