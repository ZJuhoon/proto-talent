import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdf-parse and mammoth use Node APIs; keep them out of the bundle.
  serverExternalPackages: ["pdf-parse", "mammoth", "@prisma/client"],
};

export default nextConfig;
