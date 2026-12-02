"use client";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Panel, Status } from "@/components/common/display";
import { RecordsSkeleton } from "@/components/common/skeletons";
import { EmptyState, ErrorState } from "@/components/common/states";
import type { ControlRecord, TableColumn } from "@/lib/api/schemas";
import { useModuleRecords } from "@/lib/api/queries";
import { humanize } from "@/lib/modules";
import { useUI } from "@/lib/stores/ui";
import { str } from "@/lib/values";

/** Most cards shown on one screen; card screens hold a handful of rows. */
const CARD_LIMIT = 100;

const ROUTE_LABELS: Record<string, string> = { priority: "Route priority", supports: "Supports", fallback: "Fallback", costModel: "Cost model" };

function RecordCard({ record: r, columns }: { record: ControlRecord; columns?: TableColumn[] }) {
  const openRecord = useUI((s) => s.openRecord);
  // Show cells in the screen's column order; title and status have their own places on the card.
  const keys = columns?.length ? columns.map((c) => c.key).filter((k) => k in r.cells) : Object.keys(r.cells);
  const label = (k: string) => columns?.find((c) => c.key === k)?.label ?? humanize(k);
  return (
    <Panel
      title={r.title || r.reference}
      action={
        // No API changes a row's switch; it only shows the state.
        r.enabled !== undefined ? <Switch aria-label={`${r.title} is ${r.enabled ? "on" : "off"}`} checked={r.enabled} disabled /> : <Status value={r.status ?? ""} />
      }
    >
      <dl>
        {keys.map((k) => (
          <div key={k}>
            <dt>{label(k)}</dt>
            <dd>{str(r.cells[k]) || "—"}</dd>
          </div>
        ))}
        {Object.entries(r.route ?? {}).map(([k, v]) => (
          <div key={`route-${k}`}>
            <dt>{ROUTE_LABELS[k] ?? humanize(k)}</dt>
            <dd>{Array.isArray(v) ? v.join(", ") : str(v)}</dd>
          </div>
        ))}
      </dl>
      <div className="feature-state flex-wrap">
        {r.enabled !== undefined && <Status value={r.status ?? (r.enabled ? "Active" : "Paused")} />}
        <div className="flex flex-wrap gap-2">
          {r.actions.map((a) => (
            <Button key={a.key} variant="outline" size="sm" onClick={() => openRecord(r, a.key)}>
              {a.label}
            </Button>
          ))}
          <Button variant="ghost" size="sm" onClick={() => openRecord(r)}>
            Details
          </Button>
        </div>
      </div>
    </Panel>
  );
}

/**
 * A card per record (Payment Rails, Feature Controls, Onboarding & KYC). Buttons come from each
 * row's `actions`, so they differ per card; they open the record sheet with that action picked.
 */
export function RecordCards({ module, columns }: { module: string; columns?: TableColumn[] }) {
  const res = useModuleRecords(module, { limit: CARD_LIMIT });
  if (res.error && !res.data) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!res.data) return <RecordsSkeleton label="Loading…" />;
  if (!res.data.docs.length) return <EmptyState description="No records yet." />;
  return (
    <div className="feature-grid" style={{ marginBottom: 14 }}>
      {res.data.docs.map((r) => (
        <RecordCard key={r.id} record={r} columns={columns} />
      ))}
    </div>
  );
}
