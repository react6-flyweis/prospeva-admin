"use client";

import type { ControlRecord } from "@/lib/api/schemas";
import { humanize } from "@/lib/modules";
import { str } from "@/lib/values";

/** The fields of a record picked in a form, so the user can check it is the right one. */
export function RecordSummary({ record: r }: { record: ControlRecord }) {
  const rows: [string, string][] = [
    ["Reference", r.reference],
    ...(r.title ? [["Name", r.title] as [string, string]] : []),
    ...(r.status ? [["Status", r.status] as [string, string]] : []),
    ...(r.severity ? [["Severity", r.severity] as [string, string]] : []),
    ...Object.entries(r.cells).map(([k, v]) => [humanize(k), str(v) || "—"] as [string, string]),
  ];
  return (
    <dl className="m-0 rounded-[7px] border border-[#dbe3f0] bg-[#f8faff] px-3 py-1 text-[13px]" aria-label={`Details of ${r.reference}`}>
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[130px_1fr] gap-2.5 border-b border-[#e2e8f0] py-[7px] last:border-b-0 max-[650px]:grid-cols-1 max-[650px]:gap-0.5">
          <dt className="text-[#63728a]">{k}</dt>
          <dd className="m-0 font-semibold [overflow-wrap:anywhere]">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
