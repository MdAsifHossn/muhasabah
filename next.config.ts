import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Revisiting a page within 30 s (dynamic) / 3 min (prefetched) reuses the client cache: moving around the app feels instant.
  experimental: { staleTimes: { dynamic: 30, static: 180 } },
  // Old links used /?auth=login — keeps the landing page free of query handling so it can be cached.
  async redirects() {
    return [
      { source: "/", has: [{ type: "query", key: "auth" }, { type: "query", key: "next", value: "(?<next>.+)" }], destination: "/login?next=:next", permanent: false },
      { source: "/", has: [{ type: "query", key: "auth" }], destination: "/login", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // geolocation is used by the prayer-time "my location" button.
          { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=(), payment=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
