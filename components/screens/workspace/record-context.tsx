"use client";

import type { WsContext } from "@/lib/api/schemas";
import { humanize } from "@/lib/modules";
import { BlockView } from "@/components/shell/record-block-view";
import { Timeline } from "@/components/shell/record-detail-view";

const hasContent = (v: unknown) => (Array.isArray(v) ? v.length > 0 : v && typeof v === "object" ? Object.keys(v).length > 0 : v != null && v !== "");

/**
 * The picked record's summary, activity timeline and verification evidence. The action the sheet was
 * opened for decides what comes first (evidence for "Review verification evidence").
 */
export function RecordContext({ context, action }: { context: WsContext; action: string }) {
  const evidence = Object.entries(context.evidence).filter(([, v]) => hasContent(v));
  const timeline = context.timeline.length > 0 && (
    <section key="timeline" aria-label="Activity timeline" className="grid gap-1.5">
      <h3 className="m-0 text-[13px] font-bold text-[#445971]">Activity timeline</h3>
      <Timeline items={context.timeline} />
    </section>
  );
  const proof = (
    <section key="evidence" aria-label="Verification evidence" className="grid gap-1.5">
      <h3 className="m-0 text-[13px] font-bold text-[#445971]">Verification evidence</h3>
      {evidence.length ? (
        evidence.map(([k, v]) => (
          <div key={k} className="grid gap-1">
            <h4 className="m-0 text-[12px] font-semibold text-[#536580]">{humanize(k)}</h4>
            <BlockView value={v} />
          </div>
        ))
      ) : (
        <p className="muted m-0">No verification evidence is recorded for this record.</p>
      )}
    </section>
  );
  const evidenceFirst = action === "verificationEvidence";

  return (
    <div className="grid gap-3.5">
      {context.summary.length > 0 && (
        // Same look as RecordSummary (the old sheets' picked-record details).
        <dl className="m-0 rounded-[7px] border border-[#dbe3f0] bg-[#f8faff] px-3 py-1 text-[13px]" aria-label="Record details">
          {context.summary.map((s) => (
            <div key={s.label} className="grid grid-cols-[130px_1fr] gap-2.5 border-b border-[#e2e8f0] py-[7px] last:border-b-0 max-[650px]:grid-cols-1 max-[650px]:gap-0.5">
              <dt className="text-[#63728a]">{s.label}</dt>
              <dd className="m-0 font-semibold [overflow-wrap:anywhere]">{s.value || "—"}</dd>
            </div>
          ))}
        </dl>
      )}
      {evidenceFirst ? [proof, timeline] : [timeline, (evidence.length > 0 || action === "verificationEvidence") && proof]}
    </div>
  );
}
