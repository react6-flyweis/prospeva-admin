"use client";

import { useQueryClient } from "@tanstack/react-query";
import { MetricGrid, Pill } from "@/components/common/display";
import { ModuleSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { qk, useScreen } from "@/lib/api/queries";
import { humanize, type PageDef } from "@/lib/modules";
import { KycQueue } from "./kyc-queue";
import { ActionStrip } from "./module-actions";
import { RailCards } from "./rail-cards";
import { splitPanels } from "./panels";
import { PolicyCards } from "./policy-cards";
import { RecordCards } from "./record-cards";
import { ModuleRecords } from "./records-table";
import { SCREEN_EXTRAS } from "../extras";
import { ScreenToggles } from "./toggles";

/**
 * Screens drawn as cards. The API's `layout` flag decides once it is sent (aws-dev only for now);
 * until then these are the screens the backend marked as cards.
 */
const CARD_SCREENS = new Set(["payment-rails", "feature-controls", "onboarding-kyc"]);

/** Generic screen, driven by GET /<slug> and its rows (/<slug>/records, or a dedicated list). */
export function ModuleScreen({ page }: { page: PageDef }) {
  const slug = page.key;
  const client = useQueryClient();
  const screen = useScreen(slug);
  const reload = () => void client.invalidateQueries({ queryKey: qk.module(slug) });

  if (screen.error) return <ErrorState message={screen.error.message} onRetry={reload} />;
  if (!screen.data) return <ModuleSkeleton label={`Loading ${page.name}…`} />;

  const s = screen.data;
  const panels = splitPanels(s.panels);
  const asCards = s.layout ? s.layout === "cards" : CARD_SCREENS.has(slug);
  const columns = s.table?.columns;
  const extras = SCREEN_EXTRAS[slug];
  const Extras = extras?.component;

  return (
    <>
      <ScreenToggles screen={s} />
      {panels.top}
      <MetricGrid metrics={s.metrics} />
      {panels.scalars.length > 0 && (
        <div className="action-strip">
          {panels.scalars.map((x) => (
            <Pill key={x.label} tone="blue">
              {x.label}: {x.value}
            </Pill>
          ))}
        </div>
      )}
      <ActionStrip screen={s} skip={extras?.handles} />
      {asCards ? (
        slug === "onboarding-kyc" ? (
          <KycQueue module={slug} columns={columns} />
        ) : slug === "payment-rails" ? (
          <RailCards module={slug} columns={columns} />
        ) : (
          <RecordCards module={slug} columns={columns} />
        )
      ) : (
        s.table && <ModuleRecords module={slug} title={s.table.tableTitle || `${s.title} records`} columns={columns} />
      )}
      {Object.entries(s.groups ?? {}).map(([group, t]) => (
        <div key={group} style={{ marginTop: 14 }}>
          <ModuleRecords module={slug} group={group} title={t.tableTitle || humanize(group)} columns={t.columns} />
        </div>
      ))}
      {s.policies.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <PolicyCards title="Approval policies" policies={s.policies} />
        </div>
      )}
      {Extras && (
        <div style={{ marginTop: 14 }}>
          <Extras screen={s} />
        </div>
      )}
      {panels.bottom.length > 0 && <div style={{ display: "grid", gap: 14, marginTop: 14 }}>{panels.bottom}</div>}
    </>
  );
}
