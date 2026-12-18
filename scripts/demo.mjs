// Mode DEMO Smart Village — jalan TANPA XAMPP/MySQL.
//
//   npm install     (sekali saja)
//   npm run demo    (setup database contoh + seed + jalankan server)
//
// Cara kerjanya: skema demo SQLite (prisma/schema.demo.prisma) dibuat
// otomatis dari prisma/schema.prisma (skema MySQL produksi TIDAK diubah):
// enum -> String, atribut @db.* khas MySQL dibuang, provider -> sqlite.
// Database demo adalah satu file prisma/demo.db berisi data dummy seed
// yang sama. Nanti kalau sudah oke dan mau pindah ke XAMPP/MySQL:
//   npm run xampp:setup   (generate ulang client MySQL)
// lalu ikuti bagian XAMPP di README (.env + migrate + seed).
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const mode = process.argv[2] ?? "dev"; // setup | dev | xampp

const demoEnv = {
  ...process.env,
  DATABASE_URL: "file:./demo.db",
  AUTH_SECRET:
    process.env.AUTH_SECRET && !process.env.AUTH_SECRET.includes("ganti")
      ? process.env.AUTH_SECRET
      : "demo-secret-smart-village-ganti-saat-produksi-0123456789",
  NEXT_PUBLIC_NAMA_DESA: process.env.NEXT_PUBLIC_NAMA_DESA ?? "Desa Kasomalang Kulon",
  NEXT_PUBLIC_KECAMATAN: process.env.NEXT_PUBLIC_KECAMATAN ?? "Kecamatan Kasomalang",
  NEXT_PUBLIC_KABUPATEN: process.env.NEXT_PUBLIC_KABUPATEN ?? "Kabupaten Subang",
};

function run(cmd, env = demoEnv) {
  console.log(`\n$ ${cmd}`);
  const r = spawnSync(cmd, { cwd: root, env, stdio: "inherit", shell: true });
  if (r.status !== 0) {
    console.error(`\nGagal: ${cmd} (exit ${r.status ?? "?"})`);
    process.exit(r.status ?? 1);
  }
}

function buatSkemaDemo() {
  const asli = readFileSync(join(root, "prisma", "schema.prisma"), "utf8");
  const enumNames = [...asli.matchAll(/^enum\s+(\w+)\s*\{/gm)].map((m) => m[1]);
  let s = asli;
  // Buang blok enum (SQLite tidak mendukung enum Prisma).
  s = s.replace(/^enum\s+\w+\s*\{[^}]*\}\s*/gm, "");
  // Provider MySQL -> SQLite.
  s = s.replace('provider = "mysql"', 'provider = "sqlite"');
  // Tipe enum -> String (nilai tetap sama, mis. "SUPER_ADMIN", "LUNAS").
  for (const nama of enumNames) {
    s = s.replace(new RegExp(`\\b${nama}(\\?|\\[\\])?`, "g"), "String$1");
  }
  // Default enum @default(AKTIF) -> @default("AKTIF"); now()/autoincrement()/true tetap.
  s = s.replace(/@default\(([A-Z][A-Z0-9_]*)\)/g, '@default("$1")');
  // Atribut native MySQL (@db.VarChar(16), @db.Text, @db.Date, ...) dibuang.
  s = s.replace(/\s*@db\.\w+(\([^)]*\))?/g, "");
  const header =
    "// DIBUAT OTOMATIS oleh scripts/demo.mjs dari prisma/schema.prisma — jangan edit manual.\n" +
    "// Ini skema DEMO SQLite (tanpa XAMPP). Skema produksi MySQL tetap di schema.prisma.\n\n";
  writeFileSync(join(root, "prisma", "schema.demo.prisma"), header + s);
  console.log("Skema demo SQLite dibuat: prisma/schema.demo.prisma");
}

if (mode === "xampp") {
  // Balik ke MySQL/XAMPP: generate ulang Prisma Client dari skema produksi.
  // DATABASE_URL MySQL dibaca dari .env Anda (lihat README bagian XAMPP).
  run("npx prisma generate --schema prisma/schema.prisma", process.env);
  console.log(
    "\nClient MySQL siap. Lanjut: nyalakan MySQL di XAMPP, pastikan .env benar,\n" +
      "lalu: npx prisma migrate dev --name init && npx prisma db seed && npm run dev",
  );
  process.exit(0);
}

buatSkemaDemo();
run("npx prisma generate --schema prisma/schema.demo.prisma");
run("npx prisma db push --schema prisma/schema.demo.prisma --skip-generate");
run("npx tsx prisma/seed.ts");

if (mode === "setup") {
  console.log("\nSetup demo selesai. Jalankan server: npm run demo");
  process.exit(0);
}

const port = process.env.PORT ?? "3000";
console.log(
  `\nMode demo jalan di http://localhost:${port}  (tanpa XAMPP, data contoh)\n` +
    "Login perangkat desa: admin / admin123   •   Warga: 3200000000000001 / warga123\n" +
    "Berhenti: Ctrl+C. Pindah ke XAMPP nanti: npm run xampp:setup (lihat README).",
);
run(`npx next dev -p ${port}`);
