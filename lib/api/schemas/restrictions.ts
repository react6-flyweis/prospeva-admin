import { z } from "zod";
import { optText, paginatedSchema } from "./shared";

// Account Restrictions (/account-restrictions). Built from live Render responses (Dec 2026).

const text = z.string().nullish().transform((v) => v ?? "");
const who = z.object({ id: optText, name: optText }).partial().nullish();

/** GET /account-restrictions: the screen's banner, counts and form choices. */
export const restrictionScreenSchema = z.object({
  title: z.string().default("Account Restrictions"),
  subtitle: text,
  banner: z.object({ title: text, body: text }).partial().nullish(),
  counts: z
    .object({ pending: z.number().default(0), restricted: z.number().default(0), scheduled: z.number().default(0), total: z.number().default(0), summary: text })
    .partial()
    .default({}),
  form: z
    .object({
      userTypes: z.array(z.string()).default([]),
      scopesByUserType: z.record(z.array(z.string())).default({}),
      reasonCategories: z.array(z.string()).default([]),
      attestation: text,
      notes: z.record(z.string()).default({}),
      review: text,
    })
    .default({}),
  statuses: z.array(z.string()).default([]),
});
export type RestrictionScreen = z.infer<typeof restrictionScreenSchema>;

/** GET /account-restrictions/form-options?userType=: the scopes and accounts for one user type. */
export const restrictionOptionsSchema = z.object({
  userType: optText,
  scopes: z.union([z.array(z.string()), z.record(z.array(z.string()))]).default([]),
  accounts: z.array(z.object({ ref: z.string(), label: z.string() })).default([]),
});

const historyEntrySchema = z.object({ at: optText, by: optText, action: text, note: optText });

export const restrictionSchema = z.object({
  reference: z.string(),
  userType: text,
  accountRef: text,
  accountName: text,
  scope: text,
  reasonCategory: text,
  reason: text,
  effectiveAt: optText,
  expiresAt: optText,
  activatedAt: optText,
  status: z.string().default("Pending review"),
  requestedBy: who,
  approvalRef: optText,
  restoration: z
    .object({ requestedBy: who, reason: optText, evidenceRef: optText, requestedAt: optText, approvalRef: optText })
    .partial()
    .nullish(),
  history: z.array(historyEntrySchema).default([]),
  isolationNote: optText,
  createdAt: optText,
});
export type Restriction = z.infer<typeof restrictionSchema>;

/** GET /account-restrictions/register */
export const restrictionRegisterSchema = paginatedSchema(restrictionSchema).extend({ summary: text, empty: optText });
export type RestrictionRegister = z.infer<typeof restrictionRegisterSchema>;

/** GET /account-restrictions/history */
export const restrictionHistorySchema = z.object({
  events: z
    .array(historyEntrySchema.extend({ restriction: text, account: text, scope: text }))
    .default([]),
  empty: optText,
});

/** Create, review and restore return the restriction (and the approval it opened). */
export const restrictionResultSchema = z.object({
  restriction: restrictionSchema,
  approval: z.object({ reference: z.string() }).passthrough().nullish(),
});
