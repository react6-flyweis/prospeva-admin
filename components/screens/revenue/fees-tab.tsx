"use client";

import { Panel } from "@/components/common/display";
import { SimpleTable } from "@/components/common/simple-table";
import { RecordsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { useFeesAccounts } from "@/lib/api/queries";
import { humanize } from "@/lib/modules";

/** The fee schedule and the separate account balances (never netted against each other). */
export function FeesTab({ currency }: { currency: string }) {
  const res = useFeesAccounts(currency);
  const d = res.data;
  if (res.error && !d) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!d) return <RecordsSkeleton rows={4} label="Loading fees and accounts…" />;
  const fs = d.feeSchedule;

  return (
    <div className="grid gap-3.5">
      {fs && (
        <Panel title="Fee schedule">
          <dl className="m-0 grid gap-2 p-[15px] text-[14px]">
            {fs.collectionFeePct != null && (
              <div>
                <dt className="inline font-semibold">Collection fee: </dt>
                <dd className="inline">{fs.collectionFeePct}% of the contribution</dd>
              </div>
            )}
            {Object.keys(fs.split ?? {}).length > 0 && (
              <div>
                <dt className="inline font-semibold">Fee split: </dt>
                <dd className="inline">
                  {Object.entries(fs.split ?? {})
                    .map(([k, v]) => `${humanize(k)} ${v}`)
                    .join(" · ")}
                </dd>
              </div>
            )}
            {fs.feeTreatment && <div>{fs.feeTreatment}</div>}
          </dl>
        </Panel>
      )}
      <Panel title="Accounts">
        <SimpleTable
          label="Accounts"
          rows={d.accounts}
          rowKey={(a) => a.account}
          columns={[
            { key: "account", label: "Account" },
            { key: "kind", label: "Kind" },
            { key: "balance", label: "Balance" },
            { key: "byParty", label: "By party", render: (a) => (a.byParty.length ? a.byParty.map((p) => `${p.name}: ${p.balance}`).join(" · ") : "—") },
          ]}
        />
        {d.segregation && <p className="muted">{d.segregation}</p>}
      </Panel>
    </div>
  );
}
