import { z } from "zod";
import { optText, paginatedSchema } from "./shared";

// Revenue & Settlements (/revenue-settlements). Built from live Render responses (Dec 2026).
// Amounts arrive formatted ("USD 1.00"); batch amounts are entered in USD.

const text = z.string().nullish().transform((v) => v ?? "");
const money = z.object({ amount: z.number().default(0), display: text });

/** GET /revenue-settlements: notice, banner, tabs, currencies and buttons. */
export const revenueScreenSchema = z.object({
  title: z.string().default("Revenue & Settlements"),
  subtitle: text,
  notice: optText,
  banner: z.object({ title: text, body: text, disclaimer: text }).partial().nullish(),
  tabs: z.array(z.string()).default([]),
  currencies: z.array(z.string()).default(["USD"]),
  actions: z.array(z.object({ key: z.string(), label: z.string() })).default([]),
  demoApprovalRoles: z.array(z.string()).default([]),
});
export type RevenueScreen = z.infer<typeof revenueScreenSchema>;

/** GET /revenue-settlements/summary?currency= */
export const revenueSummarySchema = z.object({
  currency: z.string().default("USD"),
  fxRate: z.number().nullish(),
  settledCollections: money.optional(),
  beneficiaryPayable: money.optional(),
  partnerPayable: money.optional(),
  agentCommissionsPayable: money.optional(),
  prospevaSettledFeeShare: money.optional(),
  prospevaUnreservedBalance: money.optional(),
  pendingCollectionsExcluded: money.optional(),
  reversedCollectionsExcluded: money.optional(),
  allocationCheck: z.object({ balanced: z.boolean().default(false), statement: text, label: text }).nullish(),
  note: optText,
});
export type RevenueSummary = z.infer<typeof revenueSummarySchema>;

/** One collection and how it splits between beneficiary, partner, agent and Prospeva. */
export const allocationSchema = z
  .object({
    reference: z.string(),
    receiptNo: text,
    beneficiary: text,
    beneficiaryType: text,
    payer: text,
    channel: text,
    status: text,
    contribution: text,
    fee: text,
    totalCharged: text,
    beneficiaryReceives: text,
    partnerShare: text,
    agentShare: text,
    prospevaFeeShare: text,
    collectedAt: optText,
    settledAt: optText,
  })
  .passthrough();
export type Allocation = z.infer<typeof allocationSchema>;

export const allocationPageSchema = paginatedSchema(allocationSchema).extend({ summary: text, currency: optText });

/** GET /revenue-settlements/receipts/:receiptNo */
export const receiptSchema = z.object({
  receipt: allocationSchema,
  allocation: z.array(z.object({ party: text, role: text, amount: text })).default([]),
  countsTowardSettled: z.boolean().optional(),
  note: optText,
});
export type Receipt = z.infer<typeof receiptSchema>;

export const PAYOUT_KINDS = ["beneficiary", "partner", "agent", "prospevaRevenue"] as const;
export type PayoutKind = (typeof PAYOUT_KINDS)[number];

export const payoutBatchSchema = z.object({
  reference: z.string(),
  kind: text,
  payee: text,
  amount: text,
  amountUsd: z.number().optional(),
  status: z.string().default("Pending approval"),
  maker: optText,
  checker: optText,
  decisionNote: optText,
  createdAt: optText,
  decidedAt: optText,
});
export type PayoutBatch = z.infer<typeof payoutBatchSchema>;

export const payoutBatchPageSchema = paginatedSchema(payoutBatchSchema).extend({ summary: text });
export const payoutBatchResultSchema = z.object({ batch: payoutBatchSchema, note: optText });

/** GET /revenue-settlements/partner-settlements?currency= */
export const partnerSettlementsSchema = z.object({
  currency: z.string().default("USD"),
  partners: z.array(z.object({ partner: text, accrued: text, paid: text, payable: text })).default([]),
  batches: z.array(payoutBatchSchema).default([]),
});

/** GET /revenue-settlements/fees-accounts?currency= */
export const feesAccountsSchema = z.object({
  currency: z.string().default("USD"),
  feeSchedule: z
    .object({ collectionFeePct: z.number().optional(), split: z.record(z.string()).default({}), feeTreatment: text })
    .partial()
    .nullish(),
  accounts: z
    .array(z.object({ account: text, kind: text, balance: text, byParty: z.array(z.object({ name: text, balance: text })).default([]) }))
    .default([]),
  segregation: optText,
});
export type FeesAccounts = z.infer<typeof feesAccountsSchema>;

export const statementSchema = z.object({
  reference: z.string(),
  period: text,
  currency: text,
  kind: text,
  status: z.string().default("Generated"),
  totals: z.record(z.union([z.string(), z.number(), z.boolean()])).default({}),
  generatedBy: optText,
  signedBy: optText,
  createdAt: optText,
});
export type Statement = z.infer<typeof statementSchema>;

export const statementPageSchema = paginatedSchema(statementSchema).extend({ summary: text });
export const statementResultSchema = z.object({ statement: statementSchema });

/** GET /revenue-settlements/history */
export const revenueHistorySchema = z.object({
  events: z.array(z.object({ at: optText, type: text, reference: text, status: text, detail: text })).default([]),
});

/** POST /revenue-settlements/review-balances */
export const balanceReviewSchema = z.object({
  passed: z.boolean().default(false),
  checks: z.array(z.object({ name: text, passed: z.boolean().default(false), detail: optText })).default([]),
  reviewedAt: optText,
});
export type BalanceReview = z.infer<typeof balanceReviewSchema>;
