import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  turbopack: { root: process.cwd() },
  // Rasmlar deyarli o‘zgarmaydi: telefon ularni bir hafta qayta so‘ramaydi
  headers: async () => ["/rasm/:path*", "/rasmlar/:path*"].map((source) => ({ source, headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] })),
};

export default config;
