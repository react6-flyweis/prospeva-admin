"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ActionDialog } from "@/components/common/action-dialog";
import { reasonField } from "@/components/common/action-list";
import { Pill, Status } from "@/components/common/display";
import { ResultView } from "@/components/common/result-view";
import { DetailsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { endpoints } from "@/lib/api/endpoints";
import type { ControlRecord } from "@/lib/api/schemas";
import { useApiRead, useApiWrite } from "@/lib/api/queries";
import { useReadOnly } from "@/lib/navigation";
import { DetailRow, when } from "./detail-row";

const SLUG = "view-as-user";

/** A support view session: details, the access log, and (while active) the user's masked view, end and elevation. */
export function VasSessionDetailView({ record }: { record: ControlRecord }) {
  const ref = record.reference;
  const readOnly = useReadOnly();
  const res = useApiRead(SLUG, ["session", ref], () => endpoints.vasSession(ref));
  const active = /active/i.test(res.data?.session.status ?? "");
  const [showView, setShowView] = useState(false);
  const view = useApiRead(SLUG, ["session-view", ref], () => endpoints.vasView(ref), showView && active);
  const write = useApiWrite(SLUG);
  const elevate = useApiWrite(SLUG, { inlineErrors: true });
  const [elevating, setElevating] = useState(false);

  if (res.error && !res.data) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!res.data) return <DetailsSkeleton rows={6} label="Loading session…" />;
  const { session: s, accessLog } = res.data;

  return (
    <div className="grid gap-3.5">
      <dl className="m-0">
        <DetailRow label="Status" value={<Status value={s.status} />} />
        <DetailRow label="Staff member" value={s.staff} />
        <DetailRow label="Viewed as" value={s.viewedAs} />
        <DetailRow label="Reason" value={s.reason} />
        <DetailRow label="Case" value={s.caseRef} />
        <DetailRow label="Started" value={when(s.startedAt)} />
        <DetailRow label="Expires" value={s.expires} />
        <DetailRow label="Access" value={s.elevated ? <Pill tone="amber">Elevated</Pill> : "Read-only"} />
      </dl>
      {active && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setShowView((v) => !v)}>
            {showView ? "Hide user's view" : "Open user's view"}
          </Button>
          <Button variant="outline" disabled={readOnly || s.elevated} onClick={() => setElevating(true)}>
            Request elevated access
          </Button>
          <Button variant="destructive" disabled={readOnly || write.isPending} onClick={() => write.mutate(() => endpoints.endVasSession(ref))}>
            {write.isPending && <Spinner />}
            End session
          </Button>
        </div>
      )}
      {showView && active && (
        <section aria-label="User's view">
          {view.error && <ErrorState message={view.error.message} onRetry={() => view.refetch()} />}
          {!view.data && !view.error && <DetailsSkeleton rows={6} label="Opening the user's view…" />}
          {view.data && (
            <>
              <p className="muted m-0 mb-2">Read-only. Masked: {view.data.masked.join(", ") || "nothing"}.</p>
              <ResultView value={view.data.data} />
            </>
          )}
        </section>
      )}
      <section aria-label="Access log">
        <h3 className="m-0 mb-2 text-[13px] font-bold text-[#445971]">Access log</h3>
        {accessLog.length ? (
          <ul className="m-0 grid list-none gap-1.5 p-0 text-[13px]">
            {accessLog.map((a, i) => (
              <li key={i}>
                {when(a.at)} · {a.by} · {a.action}
                {a.section && ` (${a.section})`}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted m-0">Nothing viewed yet.</p>
        )}
      </section>
      {elevating && (
        <ActionDialog
          title="Request elevated access"
          description="Goes to approval (role elevation). The session stays read-only until it is approved."
          fields={[reasonField(), { key: "minutes", label: "Minutes", type: "number", required: true, defaultValue: "30" }]}
          submitLabel="Submit for approval"
          onSubmit={(b) => elevate.mutateAsync(() => endpoints.requestVasElevation({ sessionRef: ref, reason: String(b.reason), minutes: Number(b.minutes) }))}
          onClose={() => setElevating(false)}
        />
      )}
    </div>
  );
}
