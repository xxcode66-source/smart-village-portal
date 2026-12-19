#!/usr/bin/env bash
# Build mode demo online (Vercel): database contoh SQLite dibuat + di-seed
# saat build, lalu ikut ter-bundle ke fungsi serverless (lihat next.config.ts).
# Data contoh saja — jalur data asli tetap MySQL/XAMPP.
set -euo pipefail
export DATABASE_URL="file:./demo.db"
npx prisma generate --schema prisma/schema.demo.prisma
npx prisma db push --schema prisma/schema.demo.prisma --skip-generate
npx tsx prisma/seed.ts
npx next build
