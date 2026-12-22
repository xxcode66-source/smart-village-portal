import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { catatLog } from "@/lib/rbac";

const KATEGORI = ["PERDES", "APBDes", "LKPJ", "BERITA_ACARA", "TANAH_LETTER_C", "LAINNYA"];
const EKSTENSI_OK = [".pdf", ".jpg", ".jpeg", ".png", ".doc", ".docx", ".xls", ".xlsx"];

export async function GET(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (admin.role === "RT") return NextResponse.json({ error: "Backend RT tidak mengakses E-Arsip desa." }, { status: 403 });
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  const arsip = await prisma.arsipDokumen.findMany({
    where: q ? { OR: [{ judulDokumen: { contains: q } }, { tags: { contains: q } }, { nomorDokumen: { contains: q } }] } : {},
    orderBy: [{ tahun: "desc" }, { createdAt: "desc" }],
    take: 100,
  });
  return NextResponse.json({ arsip });
}

export async function POST(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  if (!["SUPER_ADMIN", "KADES", "KADUS"].includes(admin.role)) return NextResponse.json({ error: "Unggah arsip hanya Super Admin/Kades/Kadus." }, { status: 403 });
  const form = await req.formData();
  const judul = String(form.get("judulDokumen") ?? "").trim();
  const kategori = String(form.get("kategori") ?? "LAINNYA");
  const tahun = Number(form.get("tahun") ?? new Date().getFullYear());
  if (!judul || !KATEGORI.includes(kategori)) return NextResponse.json({ error: "Judul dan kategori wajib valid." }, { status: 400 });

  let fileUrl = String(form.get("fileUrl") ?? "").trim();
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    const ext = path.extname(file.name).toLowerCase();
    if (!EKSTENSI_OK.includes(ext)) return NextResponse.json({ error: "Format file tidak diizinkan." }, { status: 400 });
    if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "File maksimal 10 MB." }, { status: 400 });
    const nama = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    // Di luar public/: dokumen arsip (mis. Letter C) hanya bisa dibuka
    // perangkat desa login lewat /api/arsip/file/[nama].
    const dir = path.join(process.cwd(), "private-uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, nama), Buffer.from(await file.arrayBuffer()));
    fileUrl = `/api/arsip/file/${nama}`;
  }
  if (!fileUrl) return NextResponse.json({ error: "Unggah file atau isi URL dokumen." }, { status: 400 });
  if (!fileUrl.startsWith("/api/arsip/file/") && !fileUrl.startsWith("https://"))
    return NextResponse.json({ error: "URL dokumen harus https:// atau hasil unggahan arsip." }, { status: 400 });
  if (!Number.isInteger(tahun) || tahun < 1900 || tahun > new Date().getFullYear() + 1)
    return NextResponse.json({ error: "Tahun dokumen tidak valid." }, { status: 400 });

  const arsip = await prisma.arsipDokumen.create({
    data: { judulDokumen: judul, kategori: kategori as never, nomorDokumen: String(form.get("nomorDokumen") ?? "") || null, tahun, fileUrl, tags: String(form.get("tags") ?? "") || null, uploadedBy: admin.userId },
  });
  await catatLog(admin.nama, "Unggah arsip", "arsip", judul, admin.userId);
  return NextResponse.json({ ok: true, arsip });
}
