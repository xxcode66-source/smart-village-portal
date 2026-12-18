import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client", "bcryptjs"],
  // Mode demo online: database contoh SQLite harus ikut ter-bundle ke
  // fungsi serverless agar bisa disalin ke /tmp saat runtime.
  outputFileTracingIncludes: {
    "/**": ["./prisma/demo.db"],
  },
};
export default nextConfig;
