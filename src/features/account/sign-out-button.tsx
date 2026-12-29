"use client";

import { useState } from "react";

import { loadPage, postAuth } from "./request";

export function SignOutButton() {
  const [failed, setFailed] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const result = await postAuth("/sign-out");
        if (result.ok) loadPage("/login");
        else setFailed(true);
      }}
      className="min-h-12 cursor-pointer font-medium underline underline-offset-4 hover:decoration-2"
    >
      {failed ? "Try signing out again" : "Sign out"}
    </button>
  );
}
