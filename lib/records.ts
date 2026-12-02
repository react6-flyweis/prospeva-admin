import type { ControlRecord, TableColumn } from "./api/schemas";
import { humanize } from "./modules";

export type RecordField = { id: string; header: string; value: (r: ControlRecord) => string };

const text = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : String(v));

/** A column's value: reference, title and status live on the record, everything else in `cells`. */
function cell(r: ControlRecord, key: string) {
  if (key === "reference" || key === "title" || key === "status" || key === "severity") return text(r[key]);
  return text(r.cells[key]);
}

/**
 * The table fields for a set of records. Uses the screen's column list when the API sends one;
 * otherwise reference, title, every `cells` key, then severity/status if any record has them.
 */
export function recordFields(records: ControlRecord[], columns?: TableColumn[]): RecordField[] {
  if (columns?.length) {
    const fields = columns.map((c) => ({ id: c.key, header: c.label, value: (r: ControlRecord) => cell(r, c.key) }));
    // Keep the reference visible even when the screen's columns leave it out.
    return columns.some((c) => c.key === "reference") ? fields : [{ id: "reference", header: "Reference", value: (r) => r.reference }, ...fields];
  }
  const keys: string[] = [];
  for (const r of records) for (const k of Object.keys(r.cells)) if (!keys.includes(k)) keys.push(k);
  return [
    { id: "reference", header: "Reference", value: (r) => r.reference },
    ...(records.some((r) => r.title) ? [{ id: "title", header: "Title", value: (r: ControlRecord) => text(r.title) }] : []),
    ...keys.map((k) => ({ id: `cell:${k}`, header: humanize(k), value: (r: ControlRecord) => text(r.cells[k]) })),
    ...(records.some((r) => r.severity) ? [{ id: "severity", header: "Severity", value: (r: ControlRecord) => text(r.severity) }] : []),
    ...(records.some((r) => r.status) ? [{ id: "status", header: "Status", value: (r: ControlRecord) => text(r.status) }] : []),
  ];
}

/** Headers and string rows for CSV export. */
export function recordsToRows(records: ControlRecord[], columns?: TableColumn[]) {
  const fields = recordFields(records, columns);
  return { headers: fields.map((f) => f.header), rows: records.map((r) => fields.map((f) => f.value(r))) };
}
