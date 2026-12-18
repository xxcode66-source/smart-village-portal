import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/auth";
import { filterWilayah } from "@/lib/rbac";

// Cari PBB lewat NIK pemilik / nama pemilik aktual / nama WP di SPPT / NOP.
export async function GET(req: Request) {
  const admin = await wajibAdmin();
  if (!admin) return NextResponse.json({ error: "Login perangkat desa dulu." }, { status: 401 });
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  const wilayah = filterWilayah(admin);
  const sppt = await prisma.pbbSppt.findMany({
    where: {
      ...wilayah,
      ...(q
        ? {
            OR: [
              { nop: { contains: q } },
              { namaWpSppt: { contains: q } },
              { kepemilikan: { some: { OR: [{ nikPemilik: { contains: q } }, { penduduk: { namaLengkap: { contains: q } } }] } } },
            ],
          }
        : {}),
    },
    include: {
      tagihan: { orderBy: { tahun: "asc" } },
      kepemilikan: { include: { penduduk: { select: { nik: true, namaLengkap: true } } } },
    },
    orderBy: { nop: "asc" },
    take: 100,
  });
  return NextResponse.json({ sppt });
}
