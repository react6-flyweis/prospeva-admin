"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { endpoints, type RevenuePageQuery } from "../endpoints";
import type { PayoutKind } from "../schemas";
import { errorToast, useInvalidateModule } from "./core";

// Revenue & Settlements. Keys sit under the module key, so any write refreshes the whole screen.

const SLUG = "revenue-settlements";
const key = (...parts: unknown[]) => ["module", SLUG, ...parts] as const;

/** Not key("screen"): the page head caches the generic screen payload under that key. */
export const useRevenueScreen = () => useQuery({ queryKey: key("area-screen"), queryFn: endpoints.revenueScreen });
export const useRevenueSummary = (currency: string) => useQuery({ queryKey: key("summary", currency), queryFn: () => endpoints.revenueSummary(currency) });
export const useAllocations = (q: RevenuePageQuery) =>
  useQuery({ queryKey: key("allocations", q), queryFn: () => endpoints.allocations(q), placeholderData: keepPreviousData });
export const useReceipt = (receiptNo: string | null, currency: string) =>
  useQuery({ queryKey: key("receipt", receiptNo, currency), queryFn: () => endpoints.receipt(receiptNo!, currency), enabled: !!receiptNo });
export const usePartnerSettlements = (currency: string) =>
  useQuery({ queryKey: key("partners", currency), queryFn: () => endpoints.partnerSettlements(currency) });
export const usePayoutBatches = (q: RevenuePageQuery) =>
  useQuery({ queryKey: key("batches", q), queryFn: () => endpoints.payoutBatches(q), placeholderData: keepPreviousData });
export const useFeesAccounts = (currency: string) => useQuery({ queryKey: key("fees", currency), queryFn: () => endpoints.feesAccounts(currency) });
export const useStatements = (q: RevenuePageQuery) =>
  useQuery({ queryKey: key("statements", q), queryFn: () => endpoints.statements(q), placeholderData: keepPreviousData });
export const useRevenueHistory = () => useQuery({ queryKey: key("history"), queryFn: endpoints.revenueHistory });

/** One hook for every Revenue write; the server's message is the toast. Errors toast too, except create batch (shown on its form). */
function useRevenueWrite<V>(fn: (v: V) => Promise<{ message: string }>, opts: { toastErrors?: boolean } = {}) {
  const invalidate = useInvalidateModule();
  return useMutation({
    mutationFn: fn,
    onSuccess: (r) => {
      toast.success(r.message || "Done.");
      return invalidate(SLUG);
    },
    onError: opts.toastErrors === false ? undefined : errorToast,
  });
}

export const useCreatePayoutBatch = () =>
  useRevenueWrite((v: { kind: PayoutKind; payee: string; amount: number }) => endpoints.createPayoutBatch(v), { toastErrors: false });
export const useDecidePayoutBatch = () =>
  useRevenueWrite((v: { ref: string; decision: "approve" | "reject"; note: string }) => endpoints.decidePayoutBatch(v.ref, { decision: v.decision, note: v.note }));
export const useMarkBatchPaid = () => useRevenueWrite((ref: string) => endpoints.markBatchPaid(ref));
export const useCreateStatement = () =>
  useRevenueWrite((v: { period: string; currency: string; kind: string }) => endpoints.createStatement(v), { toastErrors: false });
export const useSignStatement = () => useRevenueWrite((ref: string) => endpoints.signStatement(ref));

/** Read-only check; shows its result on the screen, no toast. */
export const useReviewBalances = () => useMutation({ mutationFn: (currency: string) => endpoints.reviewBalances(currency), onError: errorToast });
