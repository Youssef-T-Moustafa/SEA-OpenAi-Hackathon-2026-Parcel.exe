import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev server reachable through a Cloudflare quick tunnel (talk links on the phone, Twilio/OpenAI webhooks).
  allowedDevOrigins: ["*.trycloudflare.com"],
  // Tailwind CSS v4 via its Turbopack loader (Next 16 setup).
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"] },
    },
  },
  // /api/ingest reads the synthetic sample documents from disk; ship them with the function on Vercel.
  outputFileTracingIncludes: {
    "/api/ingest": ["./public/samples/**/*"],
  },
};

export default nextConfig;
