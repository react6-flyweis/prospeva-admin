import { z } from "zod";
import { arrayPageSchema, optText, text } from "./shared";

// Audit Log: a signed hash chain of staff actions. Built from live Render responses (Dec 2026).

export const auditVerifySchema = z.object({
  seq: z.number().optional(),
  signatureValid: z.boolean().default(false),
  chainLinked: z.boolean().default(false),
  status: optText,
  algorithm: optText,
  hash: optText,
});
export type AuditVerify = z.infer<typeof auditVerifySchema>;

/** GET /audit-log/events/:seq */
export const auditEventSchema = z.object({
  event: z
    .object({
      seq: z.number(),
      at: optText,
      actor: text,
      role: text,
      action: text,
      object: text,
      outcome: text,
      module: text,
      privileged: z.boolean().default(false),
      hash: optText,
      prevHash: optText,
    })
    .passthrough(),
  verification: auditVerifySchema.partial().nullish(),
});

/** GET /audit-log/integrity: the whole chain checked. */
export const auditIntegritySchema = z.object({
  checked: z.number().default(0),
  status: text,
  tamperedSequences: z.array(z.number()).default([]),
  headSeq: z.number().optional(),
});

export const auditExportSchema = z.object({
  reference: z.string(),
  status: text,
  format: text,
  approvalRef: optText,
  requestedBy: z.union([z.string(), z.object({ name: z.string() }).transform((o) => o.name)]).nullish(),
  createdAt: optText,
});
export type AuditExport = z.infer<typeof auditExportSchema>;
export const auditExportsSchema = arrayPageSchema("exports", auditExportSchema);
