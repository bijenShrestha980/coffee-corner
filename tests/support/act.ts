import { vi } from "vitest";

import { auth } from "@/auth";
import type { Staff } from "@/auth/staff";

/** Whoever the server actions see as signed in. Permissions are still read from the database. */
export function signInAs(staff: Pick<Staff, "id"> | null) {
  vi.spyOn(auth.api, "getSession").mockResolvedValue((staff && { user: { id: staff.id } }) as never);
}
