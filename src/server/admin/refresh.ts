import "server-only";

import { revalidatePath } from "next/cache";

/** Public pages are built ahead of time. This rebuilds each of them on its next visit, and refreshes the admin. */
export const refreshSite = () => revalidatePath("/", "layout");
