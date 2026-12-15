import { z } from "zod";
import { lenientArray, listPageSchema, optText, scalar, text } from "./shared";

// Workspace side sheet, on every generic screen: GET /<screen>/workspace?action=&record=.
// Shapes seen on Render (Dec 2026). A request (WSR-nnnn) is a review record only: approving it changes nothing.

/** "view" opens a read-only sheet; anything else (or none, before Dec 2026) is a request form. */
const wsMode = z
  .string()
  .nullish()
  .transform((v): "view" | "request" => (v === "view" ? "view" : "request"));

/** One thing the sheet can be opened for: a screen button, a row action or a connected control. */
export const wsActionSchema = z.object({
  key: z.string(),
  label: text,
  /** The records group a row action belongs to (e.g. leaveRequests); null for screen buttons. */
  group: z.string().nullish().transform((v) => v ?? undefined),
  /** A record must be picked before the request can go for review. */
  needsRecord: z.boolean().default(false),
  /** One of the three connected controls every record has (timeline, evidence, controlled action). */
  connected: z.boolean().default(false),
  /** "view": read-only (timeline, evidence, session history, route); no form and no request. */
  mode: wsMode,
});
export type WsAction = z.infer<typeof wsActionSchema>;

/** A record the request can name: from the first-8 list, the lookup, or the one the sheet was opened for. */
export const wsRecordSchema = z
  .object({
    reference: z.string(),
    title: text,
    subtitle: text,
    status: text,
    group: optText,
    kind: text,
  })
  .passthrough();
export type WsRecord = z.infer<typeof wsRecordSchema>;

const wsTimelineSchema = z.object({ at: optText, by: optText, action: text, note: optText });

/** The selected record's summary, timeline and evidence (evidence varies by screen). */
export const wsContextSchema = z.object({
  summary: lenientArray(z.object({ label: z.string(), value: scalar.transform((v) => (v == null ? "" : String(v))) })),
  timeline: lenientArray(wsTimelineSchema),
  evidence: z.record(z.unknown()).nullish().transform((v) => v ?? {}),
});
export type WsContext = z.infer<typeof wsContextSchema>;

export const wsFieldSchema = z.object({
  key: z.string(),
  label: text,
  /** text, textarea, date, select, checklist, lookup or file. */
  type: z.string().default("text"),
  required: z.boolean().default(false),
  maxLength: z.number().optional(),
  placeholder: optText,
  default: z.string().nullish().transform((v) => v ?? ""),
  /** date: the earliest allowed day (YYYY-MM-DD). */
  min: optText,
  max: optText,
  options: z.array(z.string()).default([]),
  /** checklist: its boxes. */
  items: lenientArray(z.object({ key: z.string(), label: text })),
  /** file: size limit and types. */
  maxKb: z.number().optional(),
  allowedMime: z.array(z.string()).default([]),
  accept: optText,
});
export type WsField = z.infer<typeof wsFieldSchema>;

const wsFormSchema = z.object({
  title: text,
  fields: lenientArray(wsFieldSchema),
  buttons: lenientArray(z.object({ key: z.string(), label: text, method: text, path: text })),
  footer: optText,
  close: optText,
});

/** GET /<screen>/workspace: everything the sheet shows for one action (and record). */
export const wsWorkspaceSchema = z.object({
  screen: z.object({ key: text, slug: text, title: text }),
  action: wsActionSchema,
  record: wsRecordSchema.nullish().transform((v) => v ?? null),
  context: wsContextSchema.nullish().transform((v) => v ?? null),
  title: text,
  subtitle: text,
  demo: z.boolean().default(false),
  steps: lenientArray(z.object({ n: z.number().optional(), key: text, label: text })),
  search: z
    .object({ label: optText, placeholder: optText, empty: optText, params: z.record(z.string()).default({}) })
    .partial()
    .nullish()
    .transform((s) => s ?? {}),
  /** The first records, for "Find a record" before anything is typed. */
  records: lenientArray(wsRecordSchema),
  /** "view": read-only, `form` is null and creating a request is refused (400 `viewOnly`). */
  mode: z.string().nullish(),
  /** null in view mode; read as an empty form so the rest of the sheet needs no null checks. */
  form: wsFormSchema.nullish().transform((f) => f ?? wsFormSchema.parse({})),
  /** View mode's own buttons (just Close). */
  buttons: lenientArray(z.object({ key: z.string(), label: text })),
  /** Every valid action for this screen. */
  actions: lenientArray(wsActionSchema),
  /** Recent requests for this action (and record). */
  requests: z.lazy(() => lenientArray(wsRequestSchema)),
});
export type WsWorkspace = z.infer<typeof wsWorkspaceSchema>;

/** The form part of a request, as the server stores it. */
export const wsRequestFormSchema = z
  .object({
    affectedScope: text,
    requestedOutcome: text,
    requestedReviewDate: text,
    recordRef: text,
    assignedTeam: text,
    proposedChange: text,
    reason: text,
    checklist: z.object({ recordScopeReviewed: z.boolean().optional(), reasonDocumented: z.boolean().optional() }).partial().nullish().transform((v) => v ?? {}),
  })
  .partial()
  .default({});

/** A workspace request (WSR-nnnn). Status: Draft → In review → … ; a discarded draft becomes Closed. */
export const wsRequestSchema = z.object({
  reference: z.string(),
  screen: text,
  action: text,
  actionLabel: text,
  title: text,
  status: z.string().default("Draft"),
  step: z.number().optional(),
  stepLabel: optText,
  record: z.object({ reference: z.string(), title: text }).nullish().transform((v) => v ?? null),
  form: wsRequestFormSchema,
  attachment: z.object({ name: z.string(), mime: text, sizeKb: z.number().optional() }).nullish().transform((v) => v ?? null),
  approvalRef: z.string().nullish().transform((v) => v ?? undefined),
  createdBy: optText,
  createdAt: optText,
  updatedAt: optText,
  history: lenientArray(wsTimelineSchema),
});
export type WsRequest = z.infer<typeof wsRequestSchema>;

/** Create / edit / submit / read: `{ request, approval? }`. */
export const wsRequestResultSchema = z.object({ request: wsRequestSchema, approval: z.record(z.unknown()).nullish() });
export type WsRequestResult = z.infer<typeof wsRequestResultSchema>;

export const wsRequestsPageSchema = listPageSchema(wsRequestSchema);

export const wsLookupSchema = z.object({ items: lenientArray(wsRecordSchema) });

/** POST /<screen>/workspace/check: validation only, nothing is saved. */
export const wsCheckSchema = z.object({
  ready: z.boolean().default(false),
  checks: lenientArray(z.object({ key: text, label: text, passed: z.boolean().default(false), detail: optText })),
  missing: z.array(z.string()).default([]),
  note: optText,
});
export type WsCheck = z.infer<typeof wsCheckSchema>;

/** A button on a record that opens the workspace (`connectedControls` on record and case responses). */
export const connectedControlSchema = z.object({ key: z.string(), label: text, method: text, path: text });
export type ConnectedControl = z.infer<typeof connectedControlSchema>;

/** action and record from a connected control's path (`/employers/workspace?action=x&record=y`). */
export function parseWorkspacePath(path: string) {
  const [p, q = ""] = path.split("?");
  const m = p.match(/^\/?([^/]+)\/workspace\/?$/);
  if (!m) return null;
  const params = new URLSearchParams(q);
  return { screen: m[1], action: params.get("action") ?? "", record: params.get("record") ?? undefined };
}
