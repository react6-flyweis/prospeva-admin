import { z } from "zod";
import { arrayPageSchema, optText, text } from "./shared";

// Approvals (maker-checker). Built from live Render responses (Dec 2026).

export const approvalSchema = z.object({
  reference: z.string(),
  action: text,
  value: text,
  owner: text,
  checks: text,
  risk: text,
  status: z.string().default("Open"),
  policy: text,
  requiredFunctions: z.array(z.string()).default([]),
  decisions: z
    .array(z.object({ name: text, fn: text, team: text, decision: text, note: optText, at: optText }))
    .default([]),
  maker: z.object({ name: text, team: text }).partial().nullish(),
  expiresAt: optText,
  expiresInMinutes: z.number().nullish(),
  executedAt: optText,
  payload: z.record(z.unknown()).default({}),
});
export type Approval = z.infer<typeof approvalSchema>;

export const approvalPolicySchema = z.object({
  key: z.string(),
  title: text,
  functionsLabel: text,
  requiredFunctions: z.array(z.string()).default([]),
  approvers: z.number().optional(),
  ttlMinutes: z.number().optional(),
});
export type ApprovalPolicy = z.infer<typeof approvalPolicySchema>;

/** GET /approvals/:ref: the request, who has signed which slot, and what the signed-in user may do. */
export const approvalDetailSchema = z.object({
  approval: approvalSchema,
  slots: z.array(z.object({ function: text, filled: z.boolean().default(false), by: optText })).default([]),
  policy: approvalPolicySchema.partial().nullish(),
  canDecide: z.boolean().default(false),
  canExecute: z.boolean().default(false),
  effect: z.object({ handler: optText, autoExecute: z.boolean().optional() }).partial().nullish(),
});
export type ApprovalDetail = z.infer<typeof approvalDetailSchema>;

export const approvalPoliciesSchema = arrayPageSchema("policies", approvalPolicySchema);

/** GET /approvals/policies/:key */
export const approvalPolicyDetailSchema = z.object({
  policy: approvalPolicySchema,
  rules: z.array(z.string()).default([]),
  /** Requests under this policy still waiting for sign-off. */
  openRequests: z.array(z.object({ reference: z.string(), action: text, status: text }).passthrough()).default([]),
});

/** Saved drafts of screen actions, submitted later for approval. */
export const approvalDraftSchema = z
  .object({ reference: z.string(), title: optText, action: optText, module: optText, status: optText, createdAt: optText })
  .passthrough();
export type ApprovalDraft = z.infer<typeof approvalDraftSchema>;
export const approvalDraftsSchema = arrayPageSchema("drafts", approvalDraftSchema);
