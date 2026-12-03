import { addMonths, format, subDays } from "date-fns";
import type { FcField, FcRequest, FcWorkspace } from "./api/schemas";

// Feature Controls → Configure sheet: field defaults and file helpers.
// The workspace response describes the fields; these defaults fill in whatever it leaves out.

export const FC_TEXT_FIELDS = ["affectedScope", "requestedOutcome", "requestedReviewDate", "recordRef", "assignedTeam", "proposedChange", "reason"] as const;
export type FcTextField = (typeof FC_TEXT_FIELDS)[number];

/** Submit needs every field except these. */
export const FC_OPTIONAL_ON_SUBMIT: readonly string[] = ["recordRef", "attachment"];

const DEFAULT_FIELDS: Record<FcTextField, { label: string; type: string }> = {
  affectedScope: { label: "Affected scope", type: "text" },
  requestedOutcome: { label: "Requested outcome", type: "text" },
  requestedReviewDate: { label: "Requested review date", type: "date" },
  recordRef: { label: "Related record", type: "lookup" },
  assignedTeam: { label: "Assigned team", type: "select" },
  proposedChange: { label: "Proposed change", type: "textarea" },
  reason: { label: "Reason", type: "textarea" },
};

export const FC_TEAMS = ["Operations", "Risk Operations", "Compliance", "Treasury", "Partner Ops", "HR", "Support", "IT"];

export const FC_CHECKLIST = [
  { key: "recordScopeReviewed", label: "I have reviewed the record scope." },
  { key: "reasonDocumented", label: "The reason is documented." },
] as const;
export type FcChecklistKey = (typeof FC_CHECKLIST)[number]["key"];

export type FcFieldDef = { key: FcTextField; label: string; type: string; required: boolean; placeholder?: string; help?: string; maxLength?: number; options: string[] };

/** The seven text fields in order, with the workspace's label, type, limits and options where it gives them. */
export function fieldDefs(ws: FcWorkspace | undefined): FcFieldDef[] {
  const byKey = new Map<string, FcField>((ws?.fields ?? []).map((f) => [f.key, f]));
  return FC_TEXT_FIELDS.map((key) => {
    const f = byKey.get(key);
    const options = f?.options.map((o) => o.value).filter(Boolean) ?? [];
    return {
      key,
      label: f?.label || DEFAULT_FIELDS[key].label,
      // recordRef is always the lookup and the date always a date, whatever the server calls them.
      type: key === "recordRef" || key === "requestedReviewDate" ? DEFAULT_FIELDS[key].type : f?.type || DEFAULT_FIELDS[key].type,
      required: f?.required ?? !FC_OPTIONAL_ON_SUBMIT.includes(key),
      placeholder: f?.placeholder,
      help: f?.help,
      maxLength: f?.maxLength,
      options: key === "assignedTeam" ? (options.length ? options : ws?.teams.length ? ws.teams : FC_TEAMS) : options,
    };
  });
}

/** Checklist labels from the workspace, matched by key or else by position. */
export function checklistDefs(ws: FcWorkspace | undefined) {
  return FC_CHECKLIST.map((c, i) => ({ key: c.key, label: ws?.checklist.find((x) => x.key === c.key)?.label || ws?.checklist[i]?.label || c.label }));
}

/** requestedReviewDate may be from yesterday up to 12 months ahead (YYYY-MM-DD). */
export function reviewDateBounds(now = new Date()) {
  return { min: format(subDays(now, 1), "yyyy-MM-dd"), max: format(addMonths(now, 12), "yyyy-MM-dd") };
}

// ---------------------------------------------------------------- attachment

const DEFAULT_MAX_BYTES = 500 * 1024;
const MIME_BY_EXT: Record<string, string> = { pdf: "application/pdf", txt: "text/plain", csv: "text/csv", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg" };
const DEFAULT_MIMES = [...new Set(Object.values(MIME_BY_EXT))];

export function attachmentRules(ws: FcWorkspace | undefined) {
  const a = ws?.attachment ?? {};
  const accept = Array.isArray(a.accept) ? a.accept : a.accept ? a.accept.split(",").map((s) => s.trim()) : [];
  const mimes = a.mimes ?? a.types ?? accept.filter((x) => x.includes("/"));
  const allowed = mimes.length ? mimes : DEFAULT_MIMES;
  const maxBytes = a.maxBytes ?? a.maxSize ?? DEFAULT_MAX_BYTES;
  return { allowed, maxBytes, accept: [...allowed, ...Object.keys(MIME_BY_EXT).map((e) => `.${e}`)].join(","), help: a.help ?? a.label };
}

export type FcAttachment = { name: string; mime: string; contentBase64: string; size: number };

/** Browsers report CSV as text/csv or application/vnd.ms-excel, so the extension decides when it's known. */
const mimeOf = (file: File) => MIME_BY_EXT[file.name.split(".").pop()?.toLowerCase() ?? ""] ?? file.type;

/** Reads a picked file as raw base64 (no data: prefix). Throws a message when the type or size is not allowed. */
export async function readAttachment(file: File, rules: { allowed: string[]; maxBytes: number }): Promise<FcAttachment> {
  const mime = mimeOf(file);
  if (!rules.allowed.includes(mime)) throw new Error("Attach a PDF, text, CSV, PNG or JPEG file.");
  if (file.size > rules.maxBytes) throw new Error(`The file is larger than ${formatBytes(rules.maxBytes)}.`);
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("The file could not be read."));
    r.readAsDataURL(file);
  });
  return { name: file.name, mime, contentBase64: dataUrl.slice(dataUrl.indexOf(",") + 1), size: file.size };
}

/** Saves a downloaded attachment through a temporary link. */
export function saveAttachment(a: { name: string; mime: string; contentBase64: string }) {
  const bytes = Uint8Array.from(atob(a.contentBase64), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: a.mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = a.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const formatBytes = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

/** Drafts are edited in the form; anything else is shown read-only. */
export const isDraft = (r: FcRequest | null | undefined) => !r || r.status.toLowerCase() === "draft";
