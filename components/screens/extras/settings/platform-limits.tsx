"use client";

import { ActionList, noteField, onePage, reasonField } from "@/components/common/action-list";
import { Panel, Status } from "@/components/common/display";
import { SimpleTable } from "@/components/common/simple-table";
import { RecordsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { endpoints } from "@/lib/api/endpoints";
import type { PlatformLimits } from "@/lib/api/schemas";
import { useApiRead } from "@/lib/api/queries";
import { humanize } from "@/lib/modules";

const SLUG = "settings";
/** The limits record the screen's changes apply to (the only one the API exposes). */
const LIMITS_REF = "CFG-TXNLIMITS";
const PERIODS: Record<string, string> = { perTxn: "Per transaction", daily: "Daily", perBatch: "Per batch" };

type Limit = { path: string; category: string; period: string; currency: string; amount: number };

/** category → period → currency → amount, flattened into rows; non-amount flags are skipped (the hard rules state them). */
function flatten(limits: PlatformLimits["limits"]): Limit[] {
  const out: Limit[] = [];
  for (const [category, periods] of Object.entries(limits)) {
    if (!periods || typeof periods !== "object") continue;
    for (const [period, amounts] of Object.entries(periods as Record<string, unknown>)) {
      if (!amounts || typeof amounts !== "object") continue;
      for (const [currency, amount] of Object.entries(amounts as Record<string, unknown>))
        if (typeof amount === "number") out.push({ path: `${category}.${period}.${currency}`, category, period, currency, amount });
    }
  }
  return out;
}

const limitLabel = (l: Limit) => `${humanize(l.category)} · ${PERIODS[l.period] ?? humanize(l.period)} · ${l.currency}`;

/** Transaction limits, the rules that can't be switched off, and staged changes waiting for approval. */
export function PlatformLimitsPanel() {
  const res = useApiRead(SLUG, ["platform-limits"], endpoints.platformLimits);
  const d = res.data;
  const limits = d ? flatten(d.limits) : [];
  const decision = (decision: "approve" | "reject") => (c: { reference: string }, b: Record<string, unknown>) =>
    endpoints.decideConfigChange(c.reference, { decision, note: String(b.note) });

  return (
    <>
      <Panel title={d ? `${d.configuration || "Transaction limits"} · ${d.environment}` : "Transaction limits"}>
        {res.error && !d && <ErrorState message={res.error.message} onRetry={() => res.refetch()} />}
        {!d && !res.error && <RecordsSkeleton rows={3} label="Loading limits…" />}
        {d && (
          <>
            <SimpleTable
              label="Transaction limits"
              rows={limits}
              rowKey={(l) => l.path}
              columns={[
                { key: "category", label: "Limit", render: (l) => humanize(l.category) },
                { key: "period", label: "Period", render: (l) => PERIODS[l.period] ?? humanize(l.period) },
                { key: "amount", label: "Amount", render: (l) => `${l.currency} ${l.amount.toLocaleString()}` },
              ]}
            />
            <div className="grid gap-1.5 p-[15px] text-[13px]">
              <span className="text-[#67758b]">
                Owner {d.owner || "—"} · Last changed {d.lastChanged || "—"}
              </span>
              {d.hardRules.map((r) => (
                <span key={r}>• {r}</span>
              ))}
            </div>
          </>
        )}
      </Panel>
      <ActionList
        slug={SLUG}
        listKey="config-changes"
        title="Limit changes"
        fetch={() => endpoints.platformLimits().then((x) => onePage(x.pendingChanges, "No limit changes waiting."))}
        rowKey={(c) => c.reference}
        columns={[
          { key: "reference", label: "Change" },
          { key: "title", label: "What" },
          { key: "change", label: "From → to", render: (c) => `${String(c.change.from ?? "—")} → ${String(c.change.to ?? "—")}` },
          { key: "status", label: "Status", render: (c) => <Status value={c.status} /> },
        ]}
        actions={[
          { label: "Approve", show: (c) => /review|open|pending/i.test(c.status), fields: [noteField()], title: (c) => `Approve ${c.reference}`, run: decision("approve") },
          { label: "Reject", destructive: true, show: (c) => /review|open|pending/i.test(c.status), fields: [noteField()], title: (c) => `Reject ${c.reference}`, run: decision("reject") },
        ]}
        create={{
          label: "Propose limit change",
          title: "Propose a limit change",
          description: "Staged for maker-checker approval (rail and fee change policy). The limit changes only once approved.",
          submitLabel: "Submit for approval",
          fields: [
            { key: "path", label: "Limit", type: "select", required: true, options: limits.map((l) => ({ value: l.path, label: `${limitLabel(l)} (now ${l.amount.toLocaleString()})` })) },
            { key: "to", label: "New amount", type: "number", required: true },
            reasonField(),
          ],
          run: (b) => endpoints.proposeConfigChange({ configRef: LIMITS_REF, path: String(b.path), to: Number(b.to), reason: String(b.reason) }),
        }}
      />
    </>
  );
}
