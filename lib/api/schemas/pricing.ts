import { z } from "zod";
import { optText, text } from "./shared";

// Payment Rails disclosure standard and Fees & FX quotes (Render, Dec 2026).

/** GET /payment-rails/disclosure-standard: what every payment screen must show before the payer confirms. */
export const disclosureStandardSchema = z.object({ fields: z.array(z.string()).default([]) });

/** POST /payment-rails/disclosure/validate. 200 either way; `compliant` says whether the disclosure passes. */
export const disclosureCheckSchema = z.object({
  channel: text,
  compliant: z.boolean().default(false),
  missing: z.array(z.string()).default([]),
  conflicts: z.array(z.unknown()).default([]),
  standard: z.array(z.string()).default([]),
});
export type DisclosureCheck = z.infer<typeof disclosureCheckSchema>;

/** POST /fees-fx/quote: the fee and FX breakdown a payer would see. */
export const feeQuoteSchema = z.object({
  feeRef: text,
  service: text,
  rail: text,
  fxRateAndSource: text,
  recipientCurrency: optText,
  currency: text,
  disclosure: z.record(z.union([z.string(), z.number()])).default({}),
});
export type FeeQuote = z.infer<typeof feeQuoteSchema>;
