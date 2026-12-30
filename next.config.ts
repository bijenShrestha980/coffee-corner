import type { NextConfig } from "next";

import { contentSecurityPolicy, originOf, pushWorkerPolicy, staffPaths } from "./src/security-headers";

const secure = Boolean(process.env.BETTER_AUTH_URL?.startsWith("https://"));
const mediaOrigin = originOf(process.env.MEDIA_URL);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  allowedDevOrigins: ["127.0.0.1"],
  images: { remotePatterns: mediaOrigin ? [new URL(`${mediaOrigin}/media/**`)] : [] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          ...(secure ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
        ],
      },
      {
        source: `/((?!(?:${staffPaths.join("|")})(?:/|$)).*)`,
        headers: [
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy({ mediaOrigin, turnstile: Boolean(process.env.TURNSTILE_SITE_KEY), development: process.env.NODE_ENV === "development", secure }),
          },
        ],
      },
      { source: "/push/:path*", headers: [{ key: "Content-Security-Policy", value: pushWorkerPolicy }] },
    ];
  },
};

export default nextConfig;
