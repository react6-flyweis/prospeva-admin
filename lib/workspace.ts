import { addMonths, format } from "date-fns";
import type { WsRequestBody } from "./api/endpoints";
import type { WsField, WsRequest, WsWorkspace } from "./api/schemas";
import { FC_CHECKLIST, type FcAttachment } from "./feature-configure";

// Workspace side sheet: the form comes from GET /<screen>/workspace (form.fields). These helpers turn it
// into form values and back into a request body.

/**
 * The record actions every screen's workspace takes. Record pages list them in `connectedControls`; a detail
 * route that doesn't (`/approvals/:ref`) gets them from here when the screen's workspace lists the key.
 */
export const RECORD_CONTROLS = [
  { key: "activityTimeline", label: "View activity timeline" },
  { key: "verificationEvidence", label: "Review verification evidence" },
  { key: "controlledAction", label: "Create controlled action" },
];

/**
 * Read-only actions (timeline, evidence, session history, route) answer with `mode: "view"` and no form:
 * the sheet shows the record and nothing can be saved.
 */
export const isWsView = (w: WsWorkspace) => w.mode === "view" || w.action.mode === "view";

/** Request statuses seen on Render (the `status` filter matches them exactly); the list adds any others it shows. */
export const WS_STATUSES = ["Draft", "In review", "Returned", "Closed"];

/** Ledger Explorer's lookup also narrows to one transaction: a typed TX-nnnn is sent as `transaction` too. */
export function lookupExtras(screen: string, q: string): Record<string, string> {
  return screen === "ledger-explorer" && /^TX-\d+$/i.test(q) ? { transaction: q.toUpperCase() } : {};
}

/** Field types drawn as plain inputs. `lookup` (the record), `checklist` and `file` have their own controls. */
const SPECIAL = ["lookup", "checklist", "file"];
export const inputFields = (ws: WsWorkspace | undefined) => (ws?.form.fields ?? []).filter((f) => !SPECIAL.includes(f.type));

export function checklistItems(ws: WsWorkspace | undefined) {
  const items = ws?.form.fields.find((f) => f.type === "checklist")?.items ?? [];
  return items.length ? items : FC_CHECKLIST.map((c) => ({ key: c.key, label: c.label }));
}

const DEFAULT_MIMES = ["application/pdf", "text/plain", "text/csv", "image/png", "image/jpeg"];

/** Attachment limits from the form's file field (500 KB; PDF, text, CSV or image by default). */
export function fileRules(ws: WsWorkspace | undefined) {
  const f = ws?.form.fields.find((x) => x.type === "file");
  const allowed = f?.allowedMime.length ? f.allowedMime : DEFAULT_MIMES;
  return { allowed, maxBytes: (f?.maxKb ?? 500) * 1024, accept: f?.accept || ".pdf,.txt,.csv,.png,.jpg,.jpeg", help: f?.label };
}

/** requestedReviewDate: from the field's `min` (or today) up to 12 months ahead. */
export function dateBounds(f: WsField | undefined, now = new Date()) {
  return { min: f?.min || format(now, "yyyy-MM-dd"), max: f?.max || format(addMonths(now, 12), "yyyy-MM-dd") };
}

export type WsValues = {
  /** The record the request is about (`record` in the body). */
  record: string;
  /** Plain fields by key (affectedScope, requestedOutcome, requestedReviewDate, assignedTeam, proposedChange, reason…). */
  text: Record<string, string>;
  checklist: Record<string, boolean>;
  /** A newly picked file; null keeps the saved one (unless removeAttachment). */
  attachment: FcAttachment | null;
  removeAttachment: boolean;
};

/**
 * Our own starting value where the server sends none: "Requested outcome" starts as the action's name
 * ("Move to monitoring"). Unlike server defaults it stays editable.
 */
const suggestion = (ws: WsWorkspace | undefined, key: string) => (key === "requestedOutcome" ? (ws?.action.label ?? "") : "");

/** Form values for a saved request, or for a new one from the fields' defaults. */
export function valuesOf(ws: WsWorkspace | undefined, r: WsRequest | null, record = ""): WsValues {
  const form = (r?.form ?? {}) as Record<string, unknown>;
  return {
    record: r ? (r.record?.reference ?? r.form.recordRef ?? "") : record,
    text: Object.fromEntries(inputFields(ws).map((f) => [f.key, r ? String(form[f.key] ?? "") : f.default || suggestion(ws, f.key)])),
    checklist: Object.fromEntries(checklistItems(ws).map((c) => [c.key, !!r?.form.checklist?.[c.key as keyof typeof r.form.checklist]])),
    attachment: null,
    removeAttachment: false,
  };
}

/** The request body: everything for a new request (what is filled in), only the changes for a draft. */
export function bodyOf(v: WsValues, before: WsValues, saved: WsRequest | null): WsRequestBody {
  const body: Record<string, unknown> = {};
  if (v.record !== before.record || (!saved && v.record)) body.record = v.record;
  for (const [k, value] of Object.entries(v.text)) {
    const t = value.trim();
    if (saved ? t !== (before.text[k] ?? "") : !!t) body[k] = t;
  }
  const changed = Object.keys(v.checklist).some((k) => v.checklist[k] !== before.checklist[k]);
  if (changed || (!saved && Object.values(v.checklist).some(Boolean))) body.checklist = v.checklist;
  if (v.attachment) body.attachment = { name: v.attachment.name, mime: v.attachment.mime, contentBase64: v.attachment.contentBase64 };
  else if (v.removeAttachment && saved?.attachment) body.removeAttachment = true;
  return body as WsRequestBody;
}

/** Saves a downloaded file through a temporary link. */
export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Drafts are edited in the form; anything else (In review, Closed, …) is read-only. */
export const isWsDraft = (r: WsRequest | null | undefined) => !r || r.status.toLowerCase() === "draft";
