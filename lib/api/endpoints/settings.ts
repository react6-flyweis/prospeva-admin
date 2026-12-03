"use client";

import { request } from "../client";
import { anySchema, integrationsSchema, notificationSettingsSchema, partnerRequestResultSchema, partnerRequestsSchema, platformLimitsSchema } from "../schemas";
import { data, enc } from "./core";

type Decision = { decision: "approve" | "reject"; note: string };
const base = "/settings/partner-config-requests";

/** Settings: limit changes and partner requests go to review; personal alert choices apply at once. */
export const settingsEndpoints = {
  platformLimits: () => data(request("GET", "/settings/platform-limits", { schema: platformLimitsSchema })),
  /** Stages a limit change for maker-checker approval. */
  proposeConfigChange: (body: { configRef: string; path: string; to: number; reason: string }) =>
    request("POST", "/settings/config-changes", { schema: anySchema, body }),
  decideConfigChange: (ref: string, body: Decision) => request("POST", `/settings/config-changes/${enc(ref)}/decision`, { schema: anySchema, body }),
  notificationSettings: () => data(request("GET", "/settings/notifications", { schema: notificationSettingsSchema })),
  savePersonalNotifications: (body: { inApp: boolean; email: boolean; sms: boolean; events: Record<string, boolean> }) =>
    request("PUT", "/settings/notifications/personal", { schema: anySchema, body }),
  integrations: () => data(request("GET", "/settings/integrations", { schema: integrationsSchema })),
  partnerRequests: (p: number) => data(request("GET", base, { schema: partnerRequestsSchema, query: { page: p } })),
  partnerRequest: (ref: string) => data(request("GET", `${base}/${enc(ref)}`, { schema: partnerRequestResultSchema })),
  /** Saves a draft. */
  createPartnerRequest: (body: Record<string, unknown>) => request("POST", base, { schema: anySchema, body }),
  updatePartnerRequest: (ref: string, body: Record<string, unknown>) => request("PUT", `${base}/${enc(ref)}`, { schema: anySchema, body }),
  /** Checks a draft is complete ("Ready to submit."); 400 lists what is missing. */
  checkPartnerRequest: (ref: string) => request("POST", `${base}/${enc(ref)}/review`, { schema: anySchema, body: {} }),
  submitPartnerRequest: (ref: string) => request("POST", `${base}/${enc(ref)}/submit`, { schema: anySchema, body: {} }),
  decidePartnerRequest: (ref: string, body: Decision) => request("POST", `${base}/${enc(ref)}/decision`, { schema: anySchema, body }),
  deletePartnerRequest: (ref: string) => request("DELETE", `${base}/${enc(ref)}`, { schema: anySchema }),
};
