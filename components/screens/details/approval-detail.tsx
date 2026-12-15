"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ActionDialog } from "@/components/common/action-dialog";
import { noteField } from "@/components/common/action-list";
import { Pill, Status } from "@/components/common/display";
import { ResultView } from "@/components/common/result-view";
import { DetailsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { RecordControlRows } from "@/components/screens/workspace/record-control-rows";
import { endpoints } from "@/lib/api/endpoints";
import type { ControlRecord } from "@/lib/api/schemas";
import { useApiRead, useApiWrite } from "@/lib/api/queries";
import { useReadOnly } from "@/lib/navigation";
import { DetailRow, when } from "./detail-row";

const SLUG = "approvals";

/** GET /approvals/:ref: the request, each required function's slot, decisions, and what the user may do now. */
export function ApprovalDetailView({ record }: { record: ControlRecord }) {
  const readOnly = useReadOnly();
  const res = useApiRead(SLUG, ["approval", record.reference], () => endpoints.approval(record.reference));
  const write = useApiWrite(SLUG);
  const decide = useApiWrite(SLUG, { inlineErrors: true });
  const [deciding, setDeciding] = useState<"approve" | "reject" | null>(null);

  if (res.error && !res.data) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!res.data) return <DetailsSkeleton rows={6} label="Loading approval…" />;
  const { approval: a, slots, policy, canDecide, canExecute, effect } = res.data;
  const open = a.status === "Open";

  return (
    <div className="grid gap-3.5">
      <dl className="m-0">
        <DetailRow label="Action" value={a.action} />
        <DetailRow label="Value" value={a.value} />
        <DetailRow label="Status" value={<Status value={a.status} />} />
        <DetailRow label="Risk" value={a.risk} />
        <DetailRow label="Policy" value={policy?.title || a.policy} />
        <DetailRow label="Maker" value={[a.maker?.name, a.maker?.team].filter(Boolean).join(" · ")} />
        <DetailRow label="Checks" value={a.checks} />
        <DetailRow label="Expires" value={open ? `${when(a.expiresAt)}${a.expiresInMinutes != null ? ` (${a.expiresInMinutes} min)` : ""}` : when(a.expiresAt)} />
        {a.executedAt && <DetailRow label="Executed" value={when(a.executedAt)} />}
        {effect?.handler && <DetailRow label="Effect" value={`${effect.handler}${effect.autoExecute ? " (runs when approved)" : ""}`} />}
      </dl>

      <section aria-label="Approver slots">
        <h3 className="m-0 mb-2 text-[13px] font-bold text-[#445971]">Required approvers</h3>
        <ul className="m-0 grid list-none gap-1.5 p-0">
          {slots.map((s) => (
            <li key={s.function} className="flex items-center justify-between gap-2 text-[13px]">
              <span>{s.function}</span>
              {s.filled ? <Pill tone="green">{s.by || "Signed"}</Pill> : <Pill tone="amber">Waiting</Pill>}
            </li>
          ))}
        </ul>
      </section>

      {a.decisions.length > 0 && (
        <section aria-label="Decisions">
          <h3 className="m-0 mb-2 text-[13px] font-bold text-[#445971]">Decisions</h3>
          <ul className="m-0 grid list-none gap-2 p-0 text-[13px]">
            {a.decisions.map((d, i) => (
              <li key={i}>
                <b>{d.decision}</b> · {d.name} ({d.fn || d.team}) · {when(d.at)}
                {d.note && <div className="text-[#67758b]">{d.note}</div>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {Object.keys(a.payload).length > 0 && (
        <section aria-label="Request details">
          <h3 className="m-0 mb-2 text-[13px] font-bold text-[#445971]">Request details</h3>
          <ResultView value={a.payload} />
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        {canDecide && (
          <>
            <Button disabled={readOnly} onClick={() => setDeciding("approve")}>
              Approve
            </Button>
            <Button variant="outline" disabled={readOnly} onClick={() => setDeciding("reject")}>
              Reject
            </Button>
          </>
        )}
        {canExecute && (
          <Button disabled={readOnly || write.isPending} onClick={() => write.mutate(() => endpoints.executeApproval(a.reference))}>
            {write.isPending && <Spinner />}
            Execute
          </Button>
        )}
        {open && (
          <Button variant="ghost" className="text-[#c52b3b]" disabled={readOnly || write.isPending} onClick={() => write.mutate(() => endpoints.withdrawApproval(a.reference))}>
            Withdraw
          </Button>
        )}
      </div>
      {!canDecide && open && <p className="muted m-0">You can&apos;t decide this request: you made it, already decided, or your function isn&apos;t one it still needs.</p>}

      {/* /approvals/:ref sends no connectedControls, but the workspace takes approval refs. */}
      <RecordControlRows screen={SLUG} reference={a.reference} />

      {deciding && (
        <ActionDialog
          title={`${deciding === "approve" ? "Approve" : "Reject"} ${a.reference}`}
          description={deciding === "reject" ? "A rejection ends the request." : "Your decision fills your function's slot."}
          fields={[noteField()]}
          submitLabel={deciding === "approve" ? "Approve" : "Reject"}
          destructive={deciding === "reject"}
          onSubmit={(body) => decide.mutateAsync(() => endpoints.decideApproval(a.reference, { decision: deciding, note: String(body.note ?? "") }))}
          onClose={() => setDeciding(null)}
        />
      )}
    </div>
  );
}
