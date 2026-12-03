import { z } from "zod";
import { lenientArray, listPageSchema, optText } from "./shared";

// Feature Controls → Configure sheet.
// aws-dev only (Dec 2026). The Postman collection has the requests but no saved responses, so these
// are built from the backend's guide and accept the likely spellings of each part.

/** "a" or { label | title | name | value } → text. */
const labelOf = (v: unknown) => {
  if (typeof v === "string") return v;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    for (const k of ["label", "title", "name", "value", "key"]) if (typeof o[k] === "string") return o[k] as string;
  }
  return "";
};
/** An array of text, or of objects with a label, as plain text. */
const textList = z
  .array(z.unknown())
  .default([])
  .transform((xs) => xs.map(labelOf).filter(Boolean));

const fcOptionSchema = z.union([
  z.string().transform((s) => ({ value: s, label: s })),
  z
    .object({ value: z.string().optional(), key: z.string().optional(), label: z.string().optional() })
    .transform((o) => ({ value: o.value ?? o.key ?? o.label ?? "", label: o.label ?? o.value ?? o.key ?? "" })),
]);

/** One form field of the sheet: type, required flag, limits and options. */
export const fcFieldSchema = z
  .object({
    key: z.string().optional(),
    name: z.string().optional(),
    label: optText,
    type: optText,
    required: z.boolean().optional(),
    placeholder: optText,
    help: optText,
    hint: optText,
    maxLength: z.number().optional(),
    minLength: z.number().optional(),
    min: z.union([z.string(), z.number()]).optional(),
    max: z.union([z.string(), z.number()]).optional(),
    options: lenientArray(fcOptionSchema),
  })
  .transform((f) => ({ ...f, key: f.key ?? f.name ?? "", help: f.help ?? f.hint }));
export type FcField = z.output<typeof fcFieldSchema>;

/** A list of fields, or an object keyed by field name. */
const fcFieldsSchema = z
  .union([z.array(z.unknown()), z.record(z.unknown())])
  .default([])
  .transform((v) => {
    const xs = Array.isArray(v) ? v : Object.entries(v).map(([key, f]) => ({ key, ...(f && typeof f === "object" ? f : {}) }));
    return xs.flatMap((x) => {
      const r = fcFieldSchema.safeParse(x);
      return r.success && r.data.key ? [r.data] : [];
    });
  });

export const fcAttachmentInfoSchema = z.object({ name: z.string().default(""), mime: z.string().default(""), size: z.number().optional() });

/** A Configure request (FRQ-nnnn): a review record only; it never changes the service. */
export const fcRequestSchema = z
  .object({
    reference: z.string(),
    serviceRef: optText,
    status: z.string().default("Draft"),
    step: z.number().optional(),
    stepLabel: optText,
    approvalRef: optText,
    affectedScope: optText,
    requestedOutcome: optText,
    requestedReviewDate: optText,
    recordRef: optText,
    assignedTeam: optText,
    proposedChange: optText,
    reason: optText,
    checklist: z.object({ recordScopeReviewed: z.boolean().default(false), reasonDocumented: z.boolean().default(false) }).partial().nullish(),
    attachment: fcAttachmentInfoSchema.nullish(),
    createdBy: z.unknown().optional(),
    createdAt: optText,
    updatedAt: optText,
    canEdit: z.boolean().optional(),
  })
  .passthrough();
export type FcRequest = z.output<typeof fcRequestSchema>;

/** Create / edit / submit return `{ request, approvalRef? }`; the request itself is accepted too. */
export const fcRequestResultSchema = z.preprocess((v) => {
  if (!v || typeof v !== "object" || !("request" in v)) return v;
  const o = v as { request?: Record<string, unknown>; approvalRef?: unknown };
  return { ...o.request, approvalRef: o.request?.approvalRef ?? o.approvalRef };
}, fcRequestSchema);

/** GET /feature-controls/records/:serviceRef/workspace: everything the Configure sheet shows. */
export const fcWorkspaceSchema = z
  .object({
    title: optText,
    subtitle: optText,
    notice: optText,
    demo: z.boolean().default(false),
    steps: textList,
    search: z
      .object({ placeholder: optText, label: optText, emptyText: optText, empty: optText, minLength: z.number().optional() })
      .partial()
      .nullish()
      .transform((s) => s ?? {}),
    fields: fcFieldsSchema,
    teams: textList,
    checklist: z
      .array(z.unknown())
      .default([])
      .transform((xs) =>
        xs.map((x) => ({ key: x && typeof x === "object" && typeof (x as { key?: unknown }).key === "string" ? (x as { key: string }).key : "", label: labelOf(x) })),
      ),
    attachment: z
      .object({
        maxBytes: z.number().optional(),
        maxSize: z.number().optional(),
        mimes: z.array(z.string()).optional(),
        accept: z.union([z.string(), z.array(z.string())]).optional(),
        types: z.array(z.string()).optional(),
        label: optText,
        help: optText,
      })
      .partial()
      .nullish()
      .transform((a) => a ?? {}),
    footer: optText,
    footerText: optText,
    closeLabel: optText,
    service: z.record(z.unknown()).nullish(),
    requests: lenientArray(fcRequestSchema),
  })
  .passthrough();
export type FcWorkspace = z.output<typeof fcWorkspaceSchema>;

/** One hit from GET /feature-controls/lookup (a service, a request or a staged change). */
const fcLookupHitSchema = z
  .object({
    reference: z.string().optional(),
    ref: z.string().optional(),
    serviceRef: z.string().optional(),
    title: optText,
    name: optText,
    type: optText,
    kind: optText,
    status: optText,
    subtitle: optText,
  })
  .transform((h) => ({
    reference: h.reference ?? h.ref ?? h.serviceRef ?? "",
    title: h.title ?? h.name ?? "",
    type: h.type ?? h.kind ?? "",
    status: h.status,
    subtitle: h.subtitle,
  }));
export type FcLookupHit = z.output<typeof fcLookupHitSchema>;

/** `{ results, message }`, or one list per kind (services, requests, changes); flattened to one list. */
export const fcLookupSchema = z
  .union([z.array(z.unknown()), z.record(z.unknown())])
  .default([])
  .transform((v) => {
    const lists: [string, unknown[]][] = Array.isArray(v)
      ? [["", v]]
      : Object.entries(v).flatMap(([k, x]) => (Array.isArray(x) ? [[k, x] as [string, unknown[]]] : []));
    const results = lists.flatMap(([kind, xs]) =>
      xs.flatMap((x) => {
        const r = fcLookupHitSchema.safeParse(x);
        return r.success && r.data.reference ? [{ ...r.data, type: r.data.type || (kind === "results" ? "" : kind.replace(/s$/, "")) }] : [];
      }),
    );
    const o = Array.isArray(v) ? {} : v;
    const message = typeof o.message === "string" ? o.message : typeof o.emptyText === "string" ? o.emptyText : undefined;
    return { results, message };
  });
export type FcLookup = z.output<typeof fcLookupSchema>;

/** GET /feature-controls/requests/:ref/attachment */
export const fcAttachmentSchema = z
  .union([z.object({ attachment: z.unknown() }).passthrough(), z.record(z.unknown())])
  .transform((v) => {
    const a = ("attachment" in v && v.attachment && typeof v.attachment === "object" ? v.attachment : v) as Record<string, unknown>;
    return { name: String(a.name ?? "attachment"), mime: String(a.mime ?? "application/octet-stream"), contentBase64: String(a.contentBase64 ?? "") };
  });

// Feature Controls → staged on/off changes (Render, Dec 2026). Staging never changes the service; approval does.

export const fcImpactSchema = z.object({
  dependentModules: z.array(z.string()).default([]),
  openRecordsInDependentModules: z.record(z.number()).default({}),
  direction: z.string().nullish().transform((v) => v ?? ""),
  risk: z.string().nullish().transform((v) => v ?? ""),
  notes: z.array(z.string()).default([]),
});
export type FcImpact = z.infer<typeof fcImpactSchema>;

export const fcChangeSchema = z.object({
  reference: z.string(),
  service: z.string().nullish().transform((v) => v ?? ""),
  title: z.string().nullish().transform((v) => v ?? ""),
  change: z.object({ enabled: z.boolean().optional(), availability: optText, reason: optText }).passthrough().default({}),
  status: z.string().nullish().transform((v) => v ?? ""),
  createdBy: z.string().nullish().transform((v) => v ?? ""),
});
export type FcChange = z.infer<typeof fcChangeSchema>;
export const fcChangesSchema = listPageSchema(fcChangeSchema);

/** GET /feature-controls/changes/:ref/impact */
export const fcChangeImpactSchema = z.object({ change: fcChangeSchema, impact: fcImpactSchema });
