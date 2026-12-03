"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { MetricGrid, Panel, Pill } from "@/components/common/display";
import { MetricsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import type { BalanceReview } from "@/lib/api/schemas";
import { useRevenueSummary } from "@/lib/api/queries";

const METRICS = [
  ["settledCollections", "Settled collections"],
  ["beneficiaryPayable", "Beneficiary funds (not revenue)"],
  ["partnerPayable", "Partner shares payable"],
  ["agentCommissionsPayable", "Agent commissions payable"],
  ["prospevaSettledFeeShare", "Prospeva settled fee share"],
  ["prospevaUnreservedBalance", "Prospeva unreserved balance"],
  ["pendingCollectionsExcluded", "Pending collections (excluded)"],
  ["reversedCollectionsExcluded", "Reversed collections (excluded)"],
] as const;

/** Balances by party for the chosen currency, the allocation identity check, and the last balance review. */
export function OverviewTab({ currency, review }: { currency: string; review: BalanceReview | null }) {
  const summary = useRevenueSummary(currency);
  const s = summary.data;
  if (summary.error && !s) return <ErrorState message={summary.error.message} onRetry={() => summary.refetch()} />;
  if (!s) return <MetricsSkeleton count={8} />;
  const check = s.allocationCheck;

  return (
    <div className="grid gap-3.5">
      <MetricGrid metrics={METRICS.flatMap(([k, label]) => (s[k] ? [{ label, value: s[k].display }] : []))} />
      {s.fxRate != null && <p className="muted m-0">Converted from USD at {s.fxRate} {s.currency} per USD (sample rate).</p>}
      {check && (
        <Panel title="Allocation check" action={<Pill tone={check.balanced ? "green" : "red"}>{check.label || (check.balanced ? "Balanced" : "Not balanced")}</Pill>}>
          <p className="p-[15px] m-0">{check.statement}</p>
        </Panel>
      )}
      {s.note && <p className="muted m-0">{s.note}</p>}
      {review && (
        <Panel title="Settlement balance review" action={<Pill tone={review.passed ? "green" : "red"}>{review.passed ? "All checks passed" : "Checks failed"}</Pill>}>
          <ul className="m-0 grid list-none gap-2 p-[15px]">
            {review.checks.map((c) => (
              <li key={c.name} className="flex items-start gap-2">
                {c.passed ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#087c46]" aria-label="Passed" /> : <XCircle size={16} className="mt-0.5 shrink-0 text-[#c52b3b]" aria-label="Failed" />}
                <span>
                  {c.name}
                  {c.detail && <span className="text-[#67758b]"> · {c.detail}</span>}
                </span>
              </li>
            ))}
          </ul>
          {review.reviewedAt && <p className="muted">Reviewed {new Date(review.reviewedAt).toLocaleString()}</p>}
        </Panel>
      )}
    </div>
  );
}
