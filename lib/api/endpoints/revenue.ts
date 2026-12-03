"use client";

import { request } from "../client";
import {
  allocationPageSchema,
  balanceReviewSchema,
  exportFileSchema,
  feesAccountsSchema,
  partnerSettlementsSchema,
  payoutBatchPageSchema,
  payoutBatchResultSchema,
  receiptSchema,
  revenueHistorySchema,
  revenueScreenSchema,
  revenueSummarySchema,
  statementPageSchema,
  statementResultSchema,
  type PayoutKind,
} from "../schemas";
import { data, enc } from "./core";

export type RevenuePageQuery = { currency?: string; search?: string; status?: string; page?: number; limit?: number };

/**
 * Revenue & Settlements. Batches and statements follow maker-checker: a different person approves
 * a batch or signs a statement. Nothing here moves money.
 */
export const revenueEndpoints = {
  revenueScreen: () => data(request("GET", "/revenue-settlements", { schema: revenueScreenSchema })),
  revenueSummary: (currency: string) => data(request("GET", "/revenue-settlements/summary", { schema: revenueSummarySchema, query: { currency } })),
  allocations: (query: RevenuePageQuery) => data(request("GET", "/revenue-settlements/allocations", { schema: allocationPageSchema, query })),
  allocationsExport: (query: RevenuePageQuery) =>
    data(request("GET", "/revenue-settlements/allocations/export", { schema: exportFileSchema, query })),
  receipt: (receiptNo: string, currency: string) =>
    data(request("GET", `/revenue-settlements/receipts/${enc(receiptNo)}`, { schema: receiptSchema, query: { currency } })),
  partnerSettlements: (currency: string) =>
    data(request("GET", "/revenue-settlements/partner-settlements", { schema: partnerSettlementsSchema, query: { currency } })),
  payoutBatches: (query: RevenuePageQuery) => data(request("GET", "/revenue-settlements/payout-batches", { schema: payoutBatchPageSchema, query })),
  feesAccounts: (currency: string) => data(request("GET", "/revenue-settlements/fees-accounts", { schema: feesAccountsSchema, query: { currency } })),
  statements: (query: RevenuePageQuery) => data(request("GET", "/revenue-settlements/statements", { schema: statementPageSchema, query })),
  revenueHistory: () => data(request("GET", "/revenue-settlements/history", { schema: revenueHistorySchema })),

  /** Reserves a settled, unreserved balance (amount in USD). 409 when it exceeds what is available. */
  createPayoutBatch: (body: { kind: PayoutKind; payee: string; amount: number }) =>
    request("POST", "/revenue-settlements/payout-batches", { schema: payoutBatchResultSchema, body }),
  /** Approve or reject (rejecting releases the reserve). The maker cannot decide their own batch. */
  decidePayoutBatch: (ref: string, body: { decision: "approve" | "reject"; note: string }) =>
    request("POST", `/revenue-settlements/payout-batches/${enc(ref)}/decision`, { schema: payoutBatchResultSchema, body }),
  /** Simulation only: no payment provider is connected. */
  markBatchPaid: (ref: string) => request("POST", `/revenue-settlements/payout-batches/${enc(ref)}/mark-paid`, { schema: payoutBatchResultSchema, body: {} }),
  createStatement: (body: { period: string; currency: string; kind: string }) =>
    request("POST", "/revenue-settlements/statements", { schema: statementResultSchema, body }),
  /** The generator cannot sign their own statement. */
  signStatement: (ref: string) => request("POST", `/revenue-settlements/statements/${enc(ref)}/sign`, { schema: statementResultSchema, body: {} }),
  reviewBalances: (currency: string) =>
    data(request("POST", "/revenue-settlements/review-balances", { schema: balanceReviewSchema, body: { currency } })),
};
