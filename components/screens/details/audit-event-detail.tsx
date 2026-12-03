"use client";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Pill } from "@/components/common/display";
import { DetailsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { endpoints } from "@/lib/api/endpoints";
import type { AuditVerify, ControlRecord } from "@/lib/api/schemas";
import { useApiRead } from "@/lib/api/queries";
import { useMutation } from "@tanstack/react-query";
import { DetailRow, when } from "./detail-row";

const SLUG = "audit-log";

/** GET /audit-log/events/:seq, and a fresh signature check on demand. */
export function AuditEventDetailView({ record }: { record: ControlRecord }) {
  const seq = record.reference;
  const res = useApiRead(SLUG, ["event", seq], () => endpoints.auditEvent(seq));
  const verify = useMutation({ mutationFn: () => endpoints.verifyAuditEvent(seq) });

  if (res.error && !res.data) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!res.data) return <DetailsSkeleton rows={6} label="Loading event…" />;
  const e = res.data.event;
  const v: Partial<AuditVerify> | null | undefined = verify.data ?? res.data.verification;

  return (
    <div className="grid gap-3.5">
      <dl className="m-0">
        <DetailRow label="Sequence" value={e.seq} />
        <DetailRow label="Time" value={when(e.at)} />
        <DetailRow label="Actor" value={[e.actor, e.role].filter(Boolean).join(" · ")} />
        <DetailRow label="Action" value={e.action} />
        <DetailRow label="Object" value={e.object} />
        <DetailRow label="Screen" value={e.module} />
        <DetailRow label="Outcome" value={e.outcome} />
        <DetailRow label="Privileged" value={e.privileged ? "Yes" : "No"} />
        <DetailRow label="Hash" value={e.hash && <code className="break-all text-[11px]">{e.hash}</code>} />
        <DetailRow label="Previous hash" value={e.prevHash && <code className="break-all text-[11px]">{e.prevHash}</code>} />
      </dl>
      {v && (
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <Pill tone={v.signatureValid ? "green" : "red"}>{v.signatureValid ? "Signature valid" : "Signature invalid"}</Pill>
          <Pill tone={v.chainLinked ? "green" : "red"}>{v.chainLinked ? "Chain linked" : "Chain broken"}</Pill>
          {v.algorithm && <span className="text-[#67758b]">{v.algorithm}</span>}
        </div>
      )}
      {verify.error && <p className="form-error m-0">{verify.error.message}</p>}
      <div>
        <Button variant="outline" disabled={verify.isPending} onClick={() => verify.mutate()}>
          {verify.isPending && <Spinner />}
          Verify again
        </Button>
      </div>
    </div>
  );
}
