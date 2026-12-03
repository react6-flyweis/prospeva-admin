"use client";

import { Panel } from "@/components/common/display";
import { SimpleTable } from "@/components/common/simple-table";
import { RecordsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { usePartnerSettlements } from "@/lib/api/queries";
import { PayoutBatchForm } from "./payout-batch-form";
import { PayoutBatches } from "./payout-batches";

/** What each partner has accrued, been paid and is owed; then payout batches for any balance. */
export function PartnersTab({ currency, readOnly }: { currency: string; readOnly: boolean }) {
  const res = usePartnerSettlements(currency);
  return (
    <div className="grid gap-3.5">
      <Panel title="Partner settlements">
        {res.error && !res.data && <ErrorState message={res.error.message} onRetry={() => res.refetch()} />}
        {!res.data && !res.error && <RecordsSkeleton rows={2} label="Loading partners…" />}
        {res.data && (
          <SimpleTable
            label="Partner settlements"
            rows={res.data.partners}
            rowKey={(p) => p.partner}
            empty="No partner shares accrued."
            columns={[
              { key: "partner", label: "Partner" },
              { key: "accrued", label: "Accrued" },
              { key: "paid", label: "Paid" },
              { key: "payable", label: "Payable" },
            ]}
          />
        )}
      </Panel>
      <PayoutBatchForm readOnly={readOnly} />
      <PayoutBatches readOnly={readOnly} />
    </div>
  );
}
