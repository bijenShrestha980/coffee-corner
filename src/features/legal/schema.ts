import { z } from "zod";

import { line } from "../content-parts";

/** Privacy policy and terms. The body is rich text. */
export const legalSchemas = { document: z.object({ title: line, updatedOn: z.iso.date(), body: z.string().min(1).max(60_000) }) };
export type LegalDocument = z.output<typeof legalSchemas.document>;
