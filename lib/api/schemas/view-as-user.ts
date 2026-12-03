import { z } from "zod";
import { listPageSchema, optText, text } from "./shared";

// View as User: audited read-only support sessions. Built from live Render responses (Dec 2026).

export const vasSessionSchema = z.object({
  reference: z.string(),
  staff: text,
  viewedAs: text,
  reason: text,
  caseRef: text,
  expires: text,
  expiresAt: optText,
  status: text,
  readOnly: z.boolean().default(true),
  elevated: z.boolean().default(false),
  startedAt: optText,
});
export type VasSession = z.infer<typeof vasSessionSchema>;
export const vasHistorySchema = listPageSchema(vasSessionSchema);

/** GET /view-as-user/sessions/:ref */
export const vasSessionDetailSchema = z.object({
  session: vasSessionSchema,
  accessLog: z.array(z.object({ at: optText, by: text, action: text, section: optText }).passthrough()).default([]),
});

/** GET /view-as-user/sessions/:ref/view: what the user sees, with sensitive fields masked. Shape varies by user type. */
export const vasViewSchema = z.object({
  readOnly: z.boolean().default(true),
  masked: z.array(z.string()).default([]),
  section: optText,
  data: z.record(z.unknown()).default({}),
});
