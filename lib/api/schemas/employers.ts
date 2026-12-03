import { z } from "zod";
import { listPageSchema, optText, text } from "./shared";

// Employers: directory, event sync, attendance corrections and employer invitations. Built from live Render responses (Dec 2026).

export const employerSchema = z.object({
  employerId: z.string(),
  name: text,
  verifiedSince: text,
  workforce: z.number().optional(),
  payrollReady: z.number().optional(),
  held: z.number().optional(),
  linkedAccounts: text,
  syncStatus: text,
  reliabilityScore: z.number().optional(),
  creditOffersRestricted: z.boolean().default(false),
});
export type Employer = z.infer<typeof employerSchema>;
export const employerDirectorySchema = listPageSchema(employerSchema);

/** GET /employers/directory/:id */
export const employerDetailSchema = z.object({
  employer: employerSchema,
  officers: z.array(z.object({ name: text, role: text, status: text })).default([]),
  connectedSystems: z.array(z.object({ name: text, scope: text, status: text, connectedOn: optText, owner: optText })).default([]),
  reliability: z
    .object({
      score: z.number().optional(),
      status: text,
      factors: z.array(z.object({ key: z.string(), label: text, weight: z.number().optional(), value: z.number().optional(), note: optText })).default([]),
    })
    .nullish(),
  restrictions: z.array(z.record(z.unknown())).default([]),
});

/** GET /employers/sync-status */
export const employerSyncSchema = z.object({
  automaticSynchronization: z.boolean().default(false),
  message: text,
  eventsByState: z.record(z.number()).default({}),
  connections: z.array(z.object({ employer: text, linked: text, status: text })).default([]),
  rule: optText,
});

/** A proposed fix to a synced attendance event; the original event is kept. */
export const employerCorrectionSchema = z.object({
  reference: z.string(),
  eventRef: text,
  employer: text,
  employee: text,
  proposedChange: text,
  reason: text,
  evidence: text,
  status: text,
  proposedBy: text,
});
export type EmployerCorrection = z.infer<typeof employerCorrectionSchema>;
export const employerCorrectionsSchema = listPageSchema(employerCorrectionSchema);

export const employerInvitationSchema = z.object({
  reference: z.string(),
  company: text,
  contact: text,
  contactEmail: text,
  status: text,
  invitedBy: text,
  createdAt: optText,
});
export const employerInvitationsSchema = listPageSchema(employerInvitationSchema);
