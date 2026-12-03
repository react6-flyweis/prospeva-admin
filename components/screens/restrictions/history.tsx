"use client";

import { Panel } from "@/components/common/display";
import { RecordsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { useRestrictionHistory } from "@/lib/api/queries";

/** Every request, review and restoration step across restrictions, newest first as the server sends it. */
export function RestrictionHistory() {
  const history = useRestrictionHistory();
  const d = history.data;
  return (
    <Panel title="Account restriction history" className="restriction-audit">
      {history.error && !d && <ErrorState message={history.error.message} onRetry={() => history.refetch()} />}
      {!d && !history.error && <RecordsSkeleton rows={3} label="Loading history…" />}
      {d && !d.events.length && <p>{d.empty || "No restriction activity saved."}</p>}
      {d?.events.map((e, i) => (
        <p key={i}>
          <b>{e.action}</b> · {e.account} · {e.scope} · {e.restriction}
          <br />
          <small>{[e.at && new Date(e.at).toLocaleString(), e.by, e.note].filter(Boolean).join(" · ")}</small>
        </p>
      ))}
    </Panel>
  );
}
