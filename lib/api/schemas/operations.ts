import { z } from "zod";
import { lenientArray, listPageSchema, optText, text } from "./shared";
import { connectedControlSchema } from "./workspace";

// Operations Center case queue (Render, Dec 2026): applications, KYC, staff access and restrictions in one list.

/** GET /operations: the hub's counters, each linking to the screen that holds the queue. */
export const opsHubSchema = z.object({
  title: text,
  subtitle: text,
  cards: lenientArray(z.object({ key: z.string(), title: text, count: z.number().default(0), detail: optText, path: text })),
  links: lenientArray(z.object({ label: text, path: text })),
});
export type OpsHub = z.infer<typeof opsHubSchema>;

export const opsCaseSchema = z.object({
  reference: z.string(),
  title: text,
  kind: text,
  status: text,
  assignee: text,
  /** An ISO time or already-formatted text ("Just now", "Today 09:14"). */
  submitted: text,
  /** The screen the case comes from (applications, onboarding-kyc, …). */
  source: text,
  open: z.boolean().default(false),
});
export type OpsCase = z.infer<typeof opsCaseSchema>;

export const opsCasesSchema = listPageSchema(opsCaseSchema).extend({
  filters: z.object({ kinds: z.array(z.string()).default([]), statuses: z.array(z.string()).default([]) }).default({}),
});
export type OpsCases = z.infer<typeof opsCasesSchema>;

/** GET /operations/cases/:ref */
export const opsCaseDetailSchema = z.object({
  case: opsCaseSchema,
  nextAction: text,
  reviewers: lenientArray(z.object({ id: z.string().nullish(), name: text, team: optText })),
  timeline: lenientArray(z.object({ at: optText, by: optText, action: text, note: optText })),
  evidence: z
    .object({
      checks: lenientArray(z.object({ key: text, label: text, passed: z.boolean().default(false) })),
      documents: lenientArray(z.object({ name: text, status: text })),
    })
    .passthrough()
    .default({}),
  /** "Escalate to supervisor": opens the operations workspace. */
  escalate: z.object({ label: text, workspace: text }).nullish(),
  connectedControls: lenientArray(connectedControlSchema),
  /** The source record: { slug, ref }. */
  open: z.object({ label: text, slug: text, ref: text }).nullish(),
});
export type OpsCaseDetail = z.infer<typeof opsCaseDetailSchema>;
