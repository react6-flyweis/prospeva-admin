"use client";

import { request } from "../client";
import { anySchema, auditEventSchema, auditExportsSchema, auditIntegritySchema, auditVerifySchema, exportFileSchema } from "../schemas";
import { data, enc } from "./core";

/** Audit Log: event detail and signature checks; exports need approval before they can be downloaded. */
export const auditEndpoints = {
  auditEvent: (seq: string) => data(request("GET", `/audit-log/events/${enc(seq)}`, { schema: auditEventSchema })),
  verifyAuditEvent: (seq: string) => data(request("GET", `/audit-log/events/${enc(seq)}/verify`, { schema: auditVerifySchema })),
  auditIntegrity: () => data(request("GET", "/audit-log/integrity", { schema: auditIntegritySchema })),
  auditExports: () => data(request("GET", "/audit-log/exports", { schema: auditExportsSchema })),
  /** Goes to approval (data export policy). */
  requestAuditExport: (body: { purpose: string; format: string; filter?: Record<string, unknown> }) =>
    request("POST", "/audit-log/exports", { schema: anySchema, body }),
  downloadAuditExport: (ref: string) => data(request("GET", `/audit-log/exports/${enc(ref)}/download`, { schema: exportFileSchema })),
};
