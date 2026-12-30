import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from "vitest";

import { pool } from "@/db";
import { env } from "@/env";
import { oneSignalProvider } from "@/server/push";
import { r2Provider } from "@/server/storage/r2";
import { checkDatabase, checkEmail, checkPush, checkSettings, checkSite, checkStorage, checkTurnstile, run } from "../../scripts/service-checks";
import { createStaff } from "../support/staff";

const live = { ...env, LOCAL_SERVICES: false, BETTER_AUTH_URL: "https://www.coffee.test", MEDIA_URL: "https://media.coffee.test", R2_ENDPOINT: "https://account.r2.test" };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("on Netlify", () => {
  // Otherwise the refused settings would stay loaded for whatever runs next.
  afterEach(() => vi.resetModules());

  // A running site has SITE_ID. NETLIFY exists only during the build.
  test.each(["SITE_ID", "NETLIFY"])("%s makes the site trust only Netlify's address header", async (name) => {
    vi.resetModules();
    vi.stubEnv("LOCAL_SERVICES", "");
    vi.stubEnv(name, "abc");
    expect((await import("@/env")).env.CLIENT_IP_HEADER).toBe("x-nf-client-connection-ip");
  });

  test("development services are refused", async () => {
    vi.resetModules();
    vi.stubEnv("SITE_ID", "abc");
    await expect(import("@/env")).rejects.toThrow("LOCAL_SERVICES: must not be set on the live site");
  });
});

describe("live check", () => {
  test("settings: finds example values, development settings and a plain http address", () => {
    expect(checkSettings(live).status).toBe("ok");
    expect(checkSettings({ ...live, BETTER_AUTH_URL: "http://www.coffee.test" }).detail).toContain("https://");
    expect(checkSettings({ ...live, LOCAL_SERVICES: true }).status).toBe("problem");
    expect(checkSettings({ ...live, EMAIL_FROM: "Coffee Corner <hello@example.com>" }).detail).toContain("EMAIL_FROM");
  });

  test("database: asks for a Super Admin with a password", async () => {
    expect((await checkDatabase(pool)).detail).toContain("no Super Admin yet");
    await createStaff("super_admin");
    expect(await checkDatabase(pool)).toMatchObject({ status: "ok" });
  });

  test("push and spam check: optional, and a refused key is a problem", async () => {
    expect((await checkPush(null)).status).toBe("skipped");
    expect((await checkTurnstile(live)).status).toBe("skipped");

    const answer = vi.fn<typeof fetch>().mockImplementation(async () => new Response("{}", { status: 403 }));
    vi.stubGlobal("fetch", answer);
    const push = oneSignalProvider({ appId: "app", apiKey: "wrong", siteUrl: live.BETTER_AUTH_URL });
    expect(await run(() => checkPush(push))).toEqual({ status: "problem", detail: "OneSignal answered 403" });

    const withKey = { ...live, TURNSTILE_SECRET_KEY: "secret" };
    answer.mockImplementation(async () => Response.json({ success: false, "error-codes": ["invalid-input-response"] }));
    expect((await checkTurnstile(withKey)).status).toBe("ok");
    answer.mockImplementation(async () => Response.json({ success: false, "error-codes": ["invalid-input-secret"] }));
    expect((await checkTurnstile(withKey)).status).toBe("problem");
  });

  test("email: sends one message, and says when email is not set up", async () => {
    const send = vi.fn().mockResolvedValue({ messageId: "1" });
    expect((await checkEmail({ name: "fake", send }, false)).status).toBe("problem");
    expect(send).not.toHaveBeenCalled();
    expect((await checkEmail({ name: "fake", send }, true, "me@coffee.test")).status).toBe("ok");
    expect(send).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ to: "me@coffee.test" }));
  });

  test("website: checks the sign-in redirect and that the build has the current settings", async () => {
    let staffPolicy = "script-src 'nonce-x'; connect-src https://account.r2.test";
    vi.stubGlobal("fetch", async (url: string) => {
      const path = new URL(url).pathname;
      if (path === "/admin") return new Response(null, { status: 307, headers: { Location: "/login" } });
      if (path === "/login") return new Response("", { headers: { "Content-Security-Policy": staffPolicy } });
      if (path === "/") return new Response("", { headers: { "Strict-Transport-Security": "max-age=1", "Content-Security-Policy": "img-src https://media.coffee.test" } });
      return new Response(null, { status: 404 });
    });
    expect(await checkSite(live)).toMatchObject({ status: "ok" });
    staffPolicy = "script-src 'nonce-x'";
    expect((await checkSite(live)).detail).toContain("Deploy again");
  });
});

/** A bucket small enough to run here. It answers real requests, so the signed addresses and headers are real too. */
describe("live check: images", () => {
  const files = new Map<string, Buffer>();
  let server: Server;
  let base: string;
  let allowedOrigin = "";

  beforeAll(async () => {
    server = createServer((request, response) => {
      const key = new URL(request.url!, "http://bucket").pathname.replace(/^\/(bucket|public)\//, "");
      if (request.method === "OPTIONS") {
        const allowed = allowedOrigin !== "" && request.headers.origin === allowedOrigin && request.headers["access-control-request-method"] === "PUT";
        return response.writeHead(allowed ? 204 : 403, allowed ? { "Access-Control-Allow-Origin": allowedOrigin } : {}).end();
      }
      if (request.method === "PUT") {
        const parts: Buffer[] = [];
        request.on("data", (part: Buffer) => parts.push(part));
        return request.on("end", () => {
          files.set(key, Buffer.concat(parts));
          response.end();
        });
      }
      if (request.method === "DELETE") return response.writeHead(files.delete(key) ? 204 : 404).end();
      const file = files.get(key);
      return file ? response.end(file) : response.writeHead(404).end();
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => new Promise((resolve) => server.close(resolve)));

  const bucket = (publicUrl: string) => r2Provider({ endpoint: base, bucket: "bucket", accessKeyId: "id", secretAccessKey: "secret", publicUrl });

  test("names the missing step, and always cleans up", async () => {
    expect((await checkStorage(null, live.BETTER_AUTH_URL)).status).toBe("problem");
    expect((await checkStorage(bucket(`${base}/public`), live.BETTER_AUTH_URL)).detail).toContain("CORS policy");
    allowedOrigin = live.BETTER_AUTH_URL;
    expect((await checkStorage(bucket(`${base}/elsewhere`), live.BETTER_AUTH_URL)).detail).toContain("MEDIA_URL");
    expect(await checkStorage(bucket(`${base}/public`), live.BETTER_AUTH_URL)).toMatchObject({ status: "ok" });
    expect(files.size).toBe(0);
  });
});
