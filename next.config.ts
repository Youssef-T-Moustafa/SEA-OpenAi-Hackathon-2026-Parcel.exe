import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // /api/ingest reads the synthetic sample documents from disk; ship them with the function on Vercel.
  outputFileTracingIncludes: {
    "/api/ingest": ["./public/samples/**/*"],
  },
};

export default nextConfig;
