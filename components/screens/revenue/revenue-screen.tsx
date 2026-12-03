"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ModuleSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { endpoints } from "@/lib/api/endpoints";
import type { BalanceReview } from "@/lib/api/schemas";
import { useReviewBalances, useRevenueScreen } from "@/lib/api/queries";
import { useReadOnly } from "@/lib/navigation";
import { useFileExport } from "@/lib/use-export";
import { AllocationsTab } from "./allocations-tab";
import { FeesTab } from "./fees-tab";
import { OverviewTab } from "./overview-tab";
import { PartnersTab } from "./partners-tab";
import { StatementsTab } from "./statements-tab";

/** The five tabs in the order the server lists them; unknown names are skipped. */
const TAB_KEYS: Record<string, "overview" | "allocations" | "partners" | "fees" | "statements"> = {
  Overview: "overview",
  "Allocations & receipts": "allocations",
  "Partner settlements": "partners",
  "Fees & accounts": "fees",
  "Statements & history": "statements",
};
const DEFAULT_TABS = Object.keys(TAB_KEYS);

/**
 * Revenue & Settlements: beneficiary funds, partner and agent shares and Prospeva's fee share kept apart.
 * Payout batches and statements need a second person. Nothing here moves money.
 */
export function RevenueScreen() {
  const screen = useRevenueScreen();
  const readOnly = useReadOnly();
  const [currency, setCurrency] = useState("USD");
  const [tab, setTab] = useState("overview");
  const [review, setReview] = useState<BalanceReview | null>(null);
  const reviewBalances = useReviewBalances();
  const exporter = useFileExport();

  if (screen.error) return <ErrorState message={screen.error.message} onRetry={() => screen.refetch()} />;
  if (!screen.data) return <ModuleSkeleton label="Loading Revenue & Settlements…" />;
  const s = screen.data;
  const tabs = (s.tabs.length ? s.tabs : DEFAULT_TABS).filter((t) => TAB_KEYS[t]);

  async function runReview() {
    try {
      setReview(await reviewBalances.mutateAsync(currency));
      setTab("overview");
    } catch {
      // Toasted by the mutation.
    }
  }

  return (
    <div className="revenue-page">
      {s.notice && (
        <p className="m-0 rounded-md border border-[#bfd3f1] bg-[#eaf2ff] px-4 py-3 text-[#163d78]" role="note">
          {s.notice}
        </p>
      )}
      {s.banner && (
        <section className="restriction-notice">
          <b>{s.banner.title}</b>
          <p>{s.banner.body}</p>
          {s.banner.disclaimer && <p className="text-[13px]">{s.banner.disclaimer}</p>}
        </section>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 font-semibold">
          Currency
          <Select value={currency} onValueChange={setCurrency}>
            <SelectTrigger className="w-28 bg-white" aria-label="Currency">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {s.currencies.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="outline" disabled={exporter.isPending} onClick={() => exporter.mutate(() => endpoints.allocationsExport({ currency }))}>
            {exporter.isPending && <Spinner />}
            {s.actions.find((a) => a.key === "exportAllocations")?.label ?? "Export allocations"}
          </Button>
          <Button variant="outline" disabled={reviewBalances.isPending} onClick={runReview}>
            {reviewBalances.isPending && <Spinner />}
            {s.actions.find((a) => a.key === "reviewBalances")?.label ?? "Review settlement balances"}
          </Button>
        </div>
      </div>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-auto flex-wrap">
          {tabs.map((t) => (
            <TabsTrigger key={t} value={TAB_KEYS[t]}>
              {t}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="overview">
          <OverviewTab currency={currency} review={review} />
        </TabsContent>
        <TabsContent value="allocations">
          <AllocationsTab currency={currency} />
        </TabsContent>
        <TabsContent value="partners">
          <PartnersTab currency={currency} readOnly={readOnly} />
        </TabsContent>
        <TabsContent value="fees">
          <FeesTab currency={currency} />
        </TabsContent>
        <TabsContent value="statements">
          <StatementsTab currency={currency} readOnly={readOnly} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
