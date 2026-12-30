const turnstileOrigin = "https://challenges.cloudflare.com";

const pushOrigins = ["https://cdn.onesignal.com", "https://api.onesignal.com", "https://onesignal.com"];

/** The push service worker fetches its code from OneSignal. It runs apart from the pages, so it has its own policy. */
export const pushWorkerPolicy = `default-src 'none'; script-src 'self' ${pushOrigins[0]}; connect-src 'self' ${pushOrigins.join(" ")}`;

/**
 * Content Security Policy. Staff pages get a fresh nonce per request (src/proxy.ts), so no inline script runs
 * unless the server wrote it. Public pages are built ahead of time and cannot carry a nonce, so they allow
 * inline scripts; there, the protection is that visitors' text is always escaped and rich text is sanitised.
 */
export function contentSecurityPolicy(options: { nonce?: string; mediaOrigin?: string; uploadOrigin?: string; turnstile?: boolean; push?: boolean; development: boolean; secure: boolean }) {
  const { nonce, mediaOrigin, uploadOrigin, turnstile, push, development, secure } = options;
  const directives: [string, ...(string | false | undefined)[]][] = [
    ["default-src", "'self'"],
    ["script-src", "'self'", nonce ? `'nonce-${nonce}'` : "'unsafe-inline'", nonce && "'strict-dynamic'", turnstile && turnstileOrigin, development && "'unsafe-eval'"],
    ["style-src", "'self'", "'unsafe-inline'"],
    ["img-src", "'self'", "data:", "blob:", mediaOrigin],
    ["font-src", "'self'"],
    ["connect-src", "'self'", uploadOrigin, ...(push ? pushOrigins : []), development && "ws:"],
    // The map on the contact page is only loaded when a visitor asks for it.
    ["frame-src", nonce ? "'none'" : "https://www.google.com", turnstile && turnstileOrigin],
    // Named because script-src would otherwise decide, and 'strict-dynamic' refuses service workers.
    ["worker-src", "'self'"],
    ["object-src", "'none'"],
    ["base-uri", "'self'"],
    ["form-action", "'self'"],
    ["frame-ancestors", "'none'"],
  ];
  if (secure) directives.push(["upgrade-insecure-requests"]);
  return directives.map((parts) => parts.filter(Boolean).join(" ")).join("; ");
}

/** Pages whose policy comes from src/proxy.ts instead of next.config.ts. */
export const staffPaths = ["admin", "login", "forgot-password", "reset-password"] as const;

export const originOf = (url: string | undefined) => (url ? new URL(url).origin : undefined);
