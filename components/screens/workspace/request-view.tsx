"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Status } from "@/components/common/display";
import { Timeline } from "@/components/shell/record-detail-view";
import { endpoints } from "@/lib/api/endpoints";
import type { WsRequest, WsWorkspace } from "@/lib/api/schemas";
import { checklistItems, inputFields, saveBlob } from "@/lib/workspace";

/** A request that is no longer a draft (In review, Closed, …): read-only, with its history. */
export function RequestView({ screen, request: r, workspace }: { screen: string; request: WsRequest; workspace: WsWorkspace }) {
  const [error, setError] = useState<string | null>(null);
  const form = r.form as Record<string, unknown>;

  async function download() {
    if (!r.attachment) return;
    setError(null);
    try {
      saveBlob(await endpoints.workspaceAttachment(screen, r.reference), r.attachment.name);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const rows: [string, React.ReactNode][] = [
    ["Status", <Status key="s" value={r.status} />],
    ["Action", r.actionLabel || r.action],
    ["Record", r.record ? [r.record.reference, r.record.title].filter(Boolean).join(" · ") : "—"],
    ...(r.approvalRef ? [["Approval", r.approvalRef] as [string, React.ReactNode]] : []),
    ...inputFields(workspace).map((f) => [f.label, String(form[f.key] ?? "") || "—"] as [string, React.ReactNode]),
    ...checklistItems(workspace).map((c) => [c.label, r.form.checklist?.[c.key as keyof typeof r.form.checklist] ? "Yes" : "No"] as [string, React.ReactNode]),
  ];

  return (
    <div className="grid gap-3.5">
      <dl className="m-0 grid gap-0">
        {rows.map(([label, v]) => (
          <div key={label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 border-b border-[#e7edf6] py-1.5 last:border-b-0">
            <dt className="text-[13px] text-[#546b88]">{label}</dt>
            <dd className="m-0 text-[13px] font-semibold whitespace-pre-wrap [overflow-wrap:anywhere]">{v}</dd>
          </div>
        ))}
        {r.attachment && (
          <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 py-1.5">
            <dt className="text-[13px] text-[#546b88]">Attachment</dt>
            <dd className="m-0">
              <Button type="button" variant="link" className="h-auto p-0" onClick={download}>
                <Download /> {r.attachment.name}
              </Button>
            </dd>
          </div>
        )}
      </dl>
      {error && <p className="form-error m-0">{error}</p>}
      {r.history.length > 0 && (
        <section aria-label="Request history" className="grid gap-1.5">
          <h3 className="m-0 text-[13px] font-bold text-[#445971]">History</h3>
          <Timeline items={r.history} />
        </section>
      )}
      <p className="muted m-0">This request is a review record only. Approving it does not change the record or anything else.</p>
    </div>
  );
}
