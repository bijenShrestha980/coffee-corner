import "server-only";

import { db, type Executor } from "@/db";
import { activityLogs } from "@/db/schema";

type Activity = {
  /** Null for visitors and failed sign-ins. */
  actorId: string | null;
  /** "subject.verb", such as "staff.role_changed". */
  action: string;
  entity?: { type: string; id: string };
  /** Never put passwords, tokens or message text here. */
  details?: Record<string, unknown>;
};

/** Pass the transaction that makes the change, so the change and its record are saved together or not at all. */
export async function logActivity({ actorId, action, entity, details = {} }: Activity, executor: Executor = db) {
  await executor.insert(activityLogs).values({ actorId, action, entityType: entity?.type, entityId: entity?.id, details });
}
