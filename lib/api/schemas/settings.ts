import { z } from "zod";
import { listPageSchema, optText, text } from "./shared";

// Settings: platform limits, notification settings, integrations and partner config requests.
// Built from live Render responses (Dec 2026).

const historyItem = z.object({ at: optText, by: text, action: text, note: optText }).passthrough();

/** A staged limit change waiting for maker-checker approval. */
export const configChangeSchema = z.object({
  reference: z.string(),
  title: text,
  status: text,
  change: z.object({ configRef: text, path: text, from: z.unknown(), to: z.unknown() }).partial().default({}),
});
export type ConfigChange = z.infer<typeof configChangeSchema>;

/** GET /settings/platform-limits. `limits` nests category → period → currency → amount. */
export const platformLimitsSchema = z.object({
  configuration: text,
  environment: text,
  owner: text,
  lastChanged: text,
  limits: z.record(z.unknown()).default({}),
  hardRules: z.array(z.string()).default([]),
  pendingChanges: z.array(configChangeSchema).default([]),
});
export type PlatformLimits = z.infer<typeof platformLimitsSchema>;

/** GET /settings/notifications: organization channels (change via approval) and the signed-in staff's own choices. */
export const notificationSettingsSchema = z.object({
  organization: z
    .object({
      channels: z.array(z.object({ key: z.string(), label: text, enabled: z.boolean().default(false), recipients: z.array(z.string()).default([]) })).default([]),
      events: z.array(z.object({ key: z.string(), label: text, channels: z.array(z.string()).default([]) })).default([]),
      quietHours: z.object({ enabled: z.boolean().default(false), start: text, end: text }).optional(),
    })
    .default({}),
  personal: z
    .object({ inApp: z.boolean().default(true), email: z.boolean().default(true), sms: z.boolean().default(false), events: z.record(z.boolean()).default({}) })
    .default({}),
  note: optText,
});
export type NotificationSettings = z.infer<typeof notificationSettingsSchema>;

/** GET /settings/integrations, with the choices for a partner config request. */
export const integrationsSchema = z.object({
  integrations: z
    .array(
      z.object({
        name: z.string(),
        capability: text,
        status: text,
        credentialExpiresInDays: z.number().optional(),
        connectedOn: optText,
      }),
    )
    .default([]),
  requestForm: z
    .object({
      environments: z.array(z.string()).default([]),
      checklist: z.array(z.string()).default([]),
      teams: z.array(z.string()).default([]),
      attachment: z.object({ maxKb: z.number().optional(), allowed: z.array(z.string()).optional(), note: optText }).optional(),
      notice: optText,
    })
    .default({}),
  note: optText,
});
export type Integrations = z.infer<typeof integrationsSchema>;

/** A partner configuration request: a review record only; it never changes a partner connection. */
export const partnerRequestSchema = z.object({
  reference: z.string(),
  status: text,
  step: z.number().optional(),
  partner: text,
  scope: text,
  environment: text,
  contractRef: text,
  effectiveDate: text,
  checklist: z.record(z.boolean()).default({}),
  recordRef: text,
  assignedTeam: text,
  proposedChange: text,
  reason: text,
  attachment: z.object({ name: text, mime: text }).passthrough().nullish(),
  createdBy: text,
  createdAt: optText,
  history: z.array(historyItem).default([]),
});
export type PartnerRequest = z.infer<typeof partnerRequestSchema>;
export const partnerRequestsSchema = listPageSchema(partnerRequestSchema);
export const partnerRequestResultSchema = z.object({ request: partnerRequestSchema });
