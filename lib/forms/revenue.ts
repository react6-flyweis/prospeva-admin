import { z } from "zod";
import { PAYOUT_KINDS } from "@/lib/api/schemas";

// Revenue & Settlements forms.

/** Prepare a payout batch. The amount is in USD and may not exceed the settled, unreserved balance (the server checks). */
export const payoutBatchFormSchema = z.object({
  kind: z.enum(PAYOUT_KINDS, { errorMap: () => ({ message: "Pick what to pay out." }) }),
  payee: z.string().trim().min(1, "Pick or enter a payee."),
  amount: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "Enter an amount in USD, e.g. 12.50.")
    .refine((v) => Number(v) > 0, "Enter an amount above zero."),
});
export type PayoutBatchFormValues = z.infer<typeof payoutBatchFormSchema>;

export const batchDecisionSchema = z.object({ note: z.string().trim().min(3, "Enter a note for the audit trail.").max(1000) });
export type BatchDecisionValues = z.infer<typeof batchDecisionSchema>;

/** Generate a monthly statement. The server does not check the period, so it is checked here (YYYY-MM, not in the future). */
export const statementFormSchema = z.object({
  period: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Pick a month.")
    .refine((v) => v <= new Date().toISOString().slice(0, 7), "Pick a month that has started."),
});
export type StatementFormValues = z.infer<typeof statementFormSchema>;
