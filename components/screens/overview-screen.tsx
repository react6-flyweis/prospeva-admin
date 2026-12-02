"use client";

import { AlertTriangle, ChevronRight, Network, Sparkles } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Progress } from "@/components/ui/progress";
import { MetricGrid, Panel, Status } from "@/components/common/display";
import { OverviewSkeleton } from "@/components/common/skeletons";
import { EmptyState, ErrorState } from "@/components/common/states";
import { fromFlatRow } from "@/lib/api/endpoints";
import { str, isObj } from "@/lib/values";
import { useOverview } from "@/lib/api/queries";
import { useGo } from "@/lib/navigation";
import { useUI } from "@/lib/stores/ui";
import { RecordsTable } from "./module/records-table";

export function OverviewScreen() {
  const go = useGo();
  const openAI = useUI((s) => s.openAI);
  const res = useOverview();
  if (res.error) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!res.data) return <OverviewSkeleton />;
  const o = res.data;
  const alert = isObj(o.panels.alertBanner) ? o.panels.alertBanner : null;
  const alertAction = alert && isObj(alert.action) ? alert.action : {};
  const insight = isObj(o.panels.aiInsight) ? o.panels.aiInsight : null;
  const insightAction = insight && isObj(insight.action) ? insight.action : {};
  const transactions = o.latestTransactions.rows.map((r) => ({ ...fromFlatRow(r, "transactions"), hasDetail: true }));
  return (
    <>
      <MetricGrid metrics={o.metrics} compact={false} />
      {alert && (
        <Alert role="note" className="attention">
          <div className="attention-icon" aria-hidden="true">
            <AlertTriangle />
          </div>
          <div>
            <AlertTitle className="line-clamp-none text-sm font-bold">{str(alert.title)}</AlertTitle>
            <AlertDescription className="block">
              <p>{str(alert.body)}</p>
            </AlertDescription>
          </div>
          <Button onClick={() => go(str(alertAction.target) || "reconciliation")}>{str(alertAction.label) || "Review"}</Button>
        </Alert>
      )}
      <div className="grid-main">
        {o.moneyMovement && (
          <Panel title={o.moneyMovement.processedLabel === "Processed value" ? "Money movement" : o.moneyMovement.processedLabel}>
            <div className="chart" style={{ minHeight: 0 }}>
              <div className="chart-total">
                <span>{o.moneyMovement.processedLabel}</span>
                <strong>{o.moneyMovement.processedValue}</strong>
                <em>{o.moneyMovement.change}</em>
              </div>
              <div style={{ flex: 1, display: "grid", gap: 14, alignContent: "center" }}>
                {o.moneyMovement.mix.map((b) => (
                  <div key={b.label}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
                      <span>{b.label}</span>
                      <b>{b.pct}%</b>
                    </div>
                    <Progress value={b.pct} />
                  </div>
                ))}
              </div>
            </div>
          </Panel>
        )}
        <Panel
          title="Rail health"
          action={
            <Button variant="link" className="text-action h-auto p-0" onClick={() => go("payment-rails")}>
              View routing <ChevronRight />
            </Button>
          }
        >
          <div className="rail-list">
            {o.railHealth.rails.map((r) => (
              <Item key={r.name} asChild className="rounded-none">
                <button onClick={() => go("payment-rails")}>
                  <ItemMedia className="rail-logo" aria-hidden="true">
                    <Network size={18} />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>
                      <b>{r.name}</b>
                    </ItemTitle>
                    {r.description && <span>{r.description}</span>}
                  </ItemContent>
                  <Status value={r.status} />
                  <strong>{r.success}</strong>
                </button>
              </Item>
            ))}
          </div>
        </Panel>
      </div>
      <div className="grid-main lower">
        <RecordsTable
          id="overview:latestTransactions"
          records={transactions}
          title="Latest transactions"
          action={
            <Button variant="link" className="text-action h-auto p-0" onClick={() => go("transactions")}>
              View all <ChevronRight />
            </Button>
          }
        />
        <Panel
          title="Approval queue"
          action={
            <Button variant="link" className="text-action h-auto p-0" onClick={() => go("approvals")}>
              Open queue <ChevronRight />
            </Button>
          }
        >
          <ApprovalList rows={o.approvalQueue.rows.slice(0, 4)} />
        </Panel>
      </div>
      {insight && (
        <div className="insight">
          <div>
            <Sparkles />
            <span>ProspevaAI insight</span>
          </div>
          <p>
            {str(insight.text)}
          </p>
          <Button
            variant="link"
            onClick={() => openAI({ prompt: str(insight.text), capability: str(insightAction.capability) || undefined, label: str(insight.title) })}
          >
            {str(insightAction.label) || "Investigate"} <ChevronRight />
          </Button>
        </div>
      )}
    </>
  );
}

function ApprovalList({ rows }: { rows: Record<string, unknown>[] }) {
  const openRecord = useUI((s) => s.openRecord);
  if (!rows.length) return <EmptyState description="Nothing waiting." />;
  return (
    <div className="approval-list">
      {rows.map((r) => {
        const ref = str(r.reference);
        return (
          <Item key={ref} asChild className="flex-nowrap rounded-none">
            <button onClick={() => openRecord(fromFlatRow(r, "approvals"))}>
              <ItemContent className="gap-0">
                <ItemTitle className="block">
                  <b>{str(r.action)}</b>
                </ItemTitle>
                <ItemDescription className="mt-[3px] line-clamp-none text-[11px] text-[#748198]">
                  {[ref, str(r.value), str(r.owner)].filter(Boolean).join(" • ")}
                </ItemDescription>
              </ItemContent>
              <Status value={str(r.checks) || "Open"} />
            </button>
          </Item>
        );
      })}
    </div>
  );
}
