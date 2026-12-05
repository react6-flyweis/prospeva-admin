"use client";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Panel, Status } from "@/components/common/display";
import { CardsSkeleton } from "@/components/common/skeletons";
import { EmptyState, ErrorState } from "@/components/common/states";
import type { ControlRecord, TableColumn } from "@/lib/api/schemas";
import { useModuleRecords } from "@/lib/api/queries";
import { humanize } from "@/lib/modules";
import { useUI } from "@/lib/stores/ui";
import { StageSwitch } from "../feature-configure/stage-switch";
import { str } from "@/lib/values";

/** Most cards shown on one screen; card screens hold a handful of rows. */
const CARD_LIMIT = 100;

/** Card screens with a Configure sheet of their own (GET /<slug>/records/:ref/workspace). */
const CONFIGURE_SCREENS = new Set(["feature-controls"]);
const isConfigure = (a: { key: string; label: string }) => /configure/i.test(a.key) || /configure/i.test(a.label);

const ROUTE_LABELS: Record<string, string> = { priority: "Route priority", supports: "Supports", fallback: "Fallback", costModel: "Cost model" };

/** A card's fields as [label, value], in the screen's column order, then any route details. */
export function cardFields(r: ControlRecord, columns?: TableColumn[]): [string, string][] {
  const keys = columns?.length ? columns.map((c) => c.key).filter((k) => k in r.cells) : Object.keys(r.cells);
  const label = (k: string) => columns?.find((c) => c.key === k)?.label ?? humanize(k);
  return [
    ...keys.map((k) => [label(k), str(r.cells[k]) || "—"] as [string, string]),
    ...Object.entries(r.route ?? {}).map(([k, v]) => [ROUTE_LABELS[k] ?? humanize(k), Array.isArray(v) ? v.join(", ") : str(v)] as [string, string]),
  ];
}

function RecordCard({ record: r, columns }: { record: ControlRecord; columns?: TableColumn[] }) {
  const openRecord = useUI((s) => s.openRecord);
  const openConfigure = useUI((s) => s.openConfigure);
  const configurable = CONFIGURE_SCREENS.has(r.module);
  // The Configure sheet replaces any "configure" row action the server sends.
  const actions = configurable ? r.actions.filter((a) => !isConfigure(a)) : r.actions;
  return (
    <Panel
      title={r.title || r.reference}
      action={
        // Feature Controls stage on/off changes from the switch; elsewhere no API changes it, so it only shows the state.
        r.enabled === undefined ? (
          <Status value={r.status ?? ""} />
        ) : configurable ? (
          <StageSwitch record={r} />
        ) : (
          <Switch aria-label={`${r.title} is ${r.enabled ? "on" : "off"}`} checked={r.enabled} disabled />
        )
      }
    >
      <dl>
        {cardFields(r, columns).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="feature-state flex-wrap">
        {r.enabled !== undefined && <Status value={r.status ?? (r.enabled ? "Active" : "Paused")} />}
        <div className="flex flex-wrap gap-2">
          {configurable && (
            <Button variant="outline" size="sm" onClick={() => openConfigure(r)}>
              Configure
            </Button>
          )}
          {actions.map((a) => (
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
  if (!res.data) return <CardsSkeleton />;
  if (!res.data.docs.length) return <EmptyState description="No records yet." />;
  return (
    <div className="feature-grid" style={{ marginBottom: 14 }}>
      {res.data.docs.map((r) => (
        <RecordCard key={r.id} record={r} columns={columns} />
      ))}
    </div>
  );
}
