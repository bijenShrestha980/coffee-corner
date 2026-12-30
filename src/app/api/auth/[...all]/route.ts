import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/auth";

const handler = toNextJsHandler(auth);

/**
 * Better Auth answers on about thirty addresses. Only the ones this site uses are open. Several of the others
 * would get around our own rules, such as changing a name without an entry in the activity log.
 */
const open = {
  GET: ["/verify-email"],
  POST: ["/sign-in/email", "/sign-out", "/request-password-reset", "/reset-password", "/change-password"],
};

const answer = (method: keyof typeof open) => (request: Request) => {
  const { pathname } = new URL(request.url);
  return open[method].some((path) => pathname === `/api/auth${path}`) ? handler[method](request) : new Response(null, { status: 404 });
};

export const GET = answer("GET");
export const POST = answer("POST");
