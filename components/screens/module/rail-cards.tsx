"use client";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Panel, Status } from "@/components/common/display";
import { CardsSkeleton } from "@/components/common/skeletons";
import { EmptyState, ErrorState } from "@/components/common/states";
import type { ControlRecord, TableColumn } from "@/lib/api/schemas";
import { useModuleRecords } from "@/lib/api/queries";
import { useUI } from "@/lib/stores/ui";
import { cardFields } from "./record-cards";

const LIMIT = 100;
/** How many fields lead the card as headline figures. */
const STATS = 3;

/** The first field that reads as a percentage (e.g. uptime "99.96%"), for the progress bar. */
function percentOf(fields: [string, string][]) {
  for (const [label, v] of fields) {
    const m = /^(\d+(?:\.\d+)?)\s*%$/.exec(v.trim());
    if (m) return { label, value: Math.min(100, Number(m[1])) };
  }
  return null;
}

function RailCard({ record: r, columns }: { record: ControlRecord; columns?: TableColumn[] }) {
  const openRecord = useUI((s) => s.openRecord);
  const fields = cardFields(r, columns);
  const percent = percentOf(fields);
  return (
    <Panel
      title={r.title || r.reference}
      action={
        r.enabled === undefined ? (
          r.status && <Status value={r.status} />
        ) : (
          // No API turns a rail on or off from here; the switch only shows the state.
          <Switch aria-label={`${r.title} is ${r.enabled ? "on" : "off"}`} checked={r.enabled} disabled />
        )
      }
    >
      <div className="grid grid-cols-3 gap-2.5 px-[15px] py-3 max-[900px]:grid-cols-2">
        {fields.slice(0, STATS).map(([k, v]) => (
          <div key={k} className="min-w-0">
            <span className="block text-[11px] text-[#7a8799]">{k}</span>
            <b className="mt-1 block text-[13px] [overflow-wrap:anywhere]">{v}</b>
          </div>
        ))}
      </div>
      {percent && (
        <Progress className="mx-[15px] mb-3 w-[calc(100%-30px)]" value={percent.value} aria-label={`${percent.label}: ${percent.value}%`} />
      )}
      {fields.length > STATS && (
        <dl className="m-0 px-[15px]">
          {fields.slice(STATS).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-t border-border py-2 text-[12px]">
              <dt className="text-[#728096]">{k}</dt>
              <dd className="m-0 text-right font-bold [overflow-wrap:anywhere]">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="button-row">
        {r.enabled !== undefined && r.status && <Status value={r.status} />}
        {r.actions.map((a) => (
          <Button key={a.key} variant="outline" size="sm" onClick={() => openRecord(r, a.key)}>
            {a.label}
          </Button>
        ))}
        <Button variant="ghost" size="sm" onClick={() => openRecord(r)}>
          Details
        </Button>
      </div>
    </Panel>
  );
}

/** Payment Rails as v13's rail cards: headline figures, a progress bar when one reads as a percentage, then the rest. */
export function RailCards({ module, columns }: { module: string; columns?: TableColumn[] }) {
  const res = useModuleRecords(module, { limit: LIMIT });
  if (res.error && !res.data) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!res.data) return <CardsSkeleton label="Loading rails…" />;
  if (!res.data.docs.length) return <EmptyState description="No rails yet." />;
  return (
    <div className="mb-3.5 grid grid-cols-2 gap-3.5 max-[900px]:grid-cols-1">
      {res.data.docs.map((r) => (
        <RailCard key={r.id} record={r} columns={columns} />
      ))}
    </div>
  );
}
