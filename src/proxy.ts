import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";

import { contentSecurityPolicy, originOf } from "./security-headers";

/**
 * Adds a strict script policy to staff pages and sends signed-out visitors to the sign-in page early.
 * This is a convenience only. The real check is in src/auth/staff.ts, which every page and action calls.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/admin") && !getSessionCookie(request, { cookiePrefix: "coffee-corner" })) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = contentSecurityPolicy({
    nonce,
    mediaOrigin: originOf(process.env.MEDIA_URL),
    uploadOrigin: originOf(process.env.R2_ENDPOINT),
    push: Boolean(process.env.ONESIGNAL_APP_ID),
    development: process.env.NODE_ENV === "development",
    secure: Boolean(process.env.BETTER_AUTH_URL?.startsWith("https://")),
  });
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = { matcher: ["/admin/:path*", "/login", "/forgot-password", "/reset-password"] };
