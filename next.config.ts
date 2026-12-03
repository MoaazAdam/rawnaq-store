import os from "node:os";
import type { NextConfig } from "next";

const isHttpsApp = (process.env.APP_URL || "").startsWith("https://");

function getLocalNetworkOrigins(): string[] {
  const origins = new Set<string>(["localhost", "127.0.0.1"]);
  const nets = os.networkInterfaces();
  for (const entries of Object.values(nets)) {
    for (const net of entries || []) {
      if (net.family === "IPv4" && !net.internal) {
        origins.add(net.address);
      }
    }
  }
  return Array.from(origins);
}

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-XSS-Protection", value: "1; mode=block" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  ...(isHttpsApp
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://res.cloudinary.com",
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  devIndicators: false,
  allowedDevOrigins: getLocalNetworkOrigins(),
  images: {
    unoptimized: true,
  },
  async headers() {
    const noindexHeaders = [
      { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
    ];
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/admin/:path*",
        headers: noindexHeaders,
      },
      {
        source: "/checkout",
        headers: noindexHeaders,
      },
      {
        source: "/orders/:path*",
        headers: noindexHeaders,
      },
      {
        source: "/track",
        headers: noindexHeaders,
      },
      {
        source: "/api/admin/:path*",
        headers: noindexHeaders,
      },
      {
        source: "/api/auth/:path*",
        headers: noindexHeaders,
      },
      {
        source: "/api/orders/:path*",
        headers: noindexHeaders,
      },
    ];
  },
};

export default nextConfig;
