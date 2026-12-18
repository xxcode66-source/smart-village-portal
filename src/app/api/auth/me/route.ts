import { NextResponse } from "next/server";
import { ambilSesi } from "@/lib/auth";

export async function GET() {
  const sesi = await ambilSesi();
  return NextResponse.json({ sesi });
}
