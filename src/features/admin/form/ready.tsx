"use client";

import { type ReactNode, useSyncExternalStore } from "react";

const never = () => () => {};

/** False until the page's script runs. On a slow connection, what is typed before that would be lost. */
export const useReady = () => useSyncExternalStore(never, () => true, () => false);

/** Switches the fields inside off until the page can keep what is typed. */
export function ReadyFields({ children }: { children: ReactNode }) {
  return (
    <fieldset disabled={!useReady()} className="contents">
      {children}
    </fieldset>
  );
}
