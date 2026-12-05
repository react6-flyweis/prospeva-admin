"use client";

import { CircleCheck, CircleX } from "lucide-react";
import { Status } from "@/components/common/display";
import { LinkRows, type LinkRow } from "@/components/common/link-rows";
import { DetailsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { SubSheet } from "@/components/shell/sub-sheet";
import { Timeline } from "@/components/shell/record-detail-view";
import { useOpsCase, useWorkspaceActionKeys } from "@/lib/api/queries";
import { parseWorkspacePath } from "@/lib/api/schemas";
import { humanize, pageByKey } from "@/lib/modules";
import { useGo } from "@/lib/navigation";
import { useUI } from "@/lib/stores/ui";
import { formatWhen } from "./format";

/**
 * One case: next action, evidence, reviewers and timeline, then its controls. Escalating, assigning a reviewer
 * and the connected controls open the Operations workspace (review requests only).
 */
export function CaseSheet({ open, reference, onClose }: { open: boolean; reference: string; onClose: () => void }) {
  const q = useOpsCase(reference);
  const wsKeys = useWorkspaceActionKeys("operations");
  const openWorkspace = useUI((s) => s.openWorkspace);
  const go = useGo();
  const d = q.data;
  const c = d?.case;

  const toWorkspace = (path: string) => {
    const t = parseWorkspacePath(path);
    if (t) openWorkspace({ ...t, record: t.record ?? reference });
  };
  const source = d?.open?.slug ? pageByKey(d.open.slug) : undefined;
  const rows: LinkRow[] = d
    ? [
        ...(d.escalate?.workspace ? [{ key: "escalate", label: d.escalate.label || "Escalate to supervisor", onClick: () => toWorkspace(d.escalate!.workspace) }] : []),
        ...(wsKeys.data?.has("assignReviewer")
          ? [{ key: "assign", label: "Assign reviewer", onClick: () => openWorkspace({ screen: "operations", action: "assignReviewer", record: reference }) }]
          : []),
        ...d.connectedControls.map((x) => ({ key: x.key, label: x.label, onClick: () => toWorkspace(x.path) })),
        // The source screen is opened when the app has it (Employer & business approvals is not in this panel yet).
        ...(source ? [{ key: "source", label: `${d.open?.label || "Open source record"} (${source.name})`, onClick: () => go(source.key) }] : []),
      ]
    : [];

  return (
    <SubSheet open={open} title={c?.title || reference} description={c ? `${reference} • ${c.kind}` : reference} onClose={onClose}>
      {q.error && <ErrorState message={q.error.message} onRetry={() => q.refetch()} />}
      {q.isPending && <DetailsSkeleton rows={6} label="Loading case…" />}
      {d && c && (
        <div className="grid gap-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <Status value={c.status} />
            <span className="text-[13px] text-[#536580]">
              {[c.assignee && `Assignee: ${c.assignee}`, c.submitted && `Submitted ${formatWhen(c.submitted)}`].filter(Boolean).join(" • ")}
            </span>
          </div>
          {d.nextAction && (
            <p className="m-0 rounded-md border border-[#bfd3f1] bg-[#eaf2ff] px-3 py-2 text-[13px] text-[#163d78]" role="note">
              <b>Next action:</b> {d.nextAction}
            </p>
          )}

          {rows.length > 0 && <LinkRows title="Connected controls" rows={rows} />}

          {d.evidence.checks.length > 0 && (
            <section aria-label="Checks" className="grid gap-1.5">
              <h3 className="m-0 text-[13px] font-bold text-[#445971]">Checks</h3>
              <ul className="m-0 grid list-none gap-1.5 p-0">
                {d.evidence.checks.map((x) => (
                  <li key={x.key || x.label} className="flex items-start gap-2 text-[13px]">
                    {x.passed ? (
                      <CircleCheck className="mt-0.5 size-4 shrink-0 text-[#087c46]" aria-label="Passed" />
                    ) : (
                      <CircleX className="mt-0.5 size-4 shrink-0 text-[#c52b3b]" aria-label="Not passed" />
                    )}
                    <span>{x.label || humanize(x.key)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {d.evidence.documents.length > 0 && (
            <section aria-label="Documents" className="grid gap-1.5">
              <h3 className="m-0 text-[13px] font-bold text-[#445971]">Documents</h3>
              <ul className="m-0 grid list-none gap-1 p-0">
                {d.evidence.documents.map((x) => (
                  <li key={x.name} className="flex items-center justify-between gap-2 border-b border-[#e7edf6] py-1.5 text-[13px] last:border-b-0">
                    <span>{x.name}</span>
                    <Status value={x.status} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section aria-label="Activity timeline" className="grid gap-1.5">
            <h3 className="m-0 text-[13px] font-bold text-[#445971]">Activity timeline</h3>
            {d.timeline.length ? <Timeline items={d.timeline} /> : <p className="muted m-0">No activity recorded yet.</p>}
          </section>
          {d.reviewers.length > 0 && (
            <section aria-label="Reviewers" className="grid gap-1.5">
              <h3 className="m-0 text-[13px] font-bold text-[#445971]">Reviewers who can take this case</h3>
              <p className="m-0 text-[13px] text-[#14233c]">
                {d.reviewers
                  .filter((r) => r.id)
                  .map((r) => (r.team ? `${r.name} (${r.team})` : r.name))
                  .join(", ")}
              </p>
            </section>
          )}
        </div>
      )}
    </SubSheet>
  );
}
