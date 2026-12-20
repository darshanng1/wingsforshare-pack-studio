import type { NextConfig } from "next";

// `npm run export` builds a static site into out/ for plain web hosting.
const demo =
  process.env.npm_lifecycle_event === "export" || process.env.DEMO_EXPORT === "1";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "*.vercel.run", "*.p1.mlaiworld.com"],
  output: demo ? "export" : undefined,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  images: { unoptimized: true },
};

export default nextConfig;
