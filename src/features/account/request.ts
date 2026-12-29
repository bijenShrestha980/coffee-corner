type Result = { ok: true } | { ok: false; status: number; code: string };

/** Calls a Better Auth route from the browser. */
export async function postAuth(path: string, body: Record<string, unknown> = {}): Promise<Result> {
  try {
    const response = await fetch(`/api/auth${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) return { ok: true };
    const reply = (await response.json().catch(() => null)) as { code?: string } | null;
    return { ok: false, status: response.status, code: reply?.code ?? "UNKNOWN" };
  } catch {
    return { ok: false, status: 0, code: "OFFLINE" };
  }
}

/** A full page load on purpose: it drops everything the browser kept from before signing in or out. */
export function loadPage(path: "/admin" | "/login" | "/login?reset=1") {
  window.location.assign(path);
}

export const commonMessage = (status: number) => {
  if (status === 429) return "Too many attempts. Wait 15 minutes, then try again.";
  if (status === 0) return "The site could not be reached. Check your connection and try again.";
  return "Something went wrong. Please try again.";
};
