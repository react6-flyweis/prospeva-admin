"use client";

import { request } from "../client";
import { disclosureCheckSchema, disclosureStandardSchema, feeQuoteSchema } from "../schemas";
import { data } from "./core";

/** Payer-facing pricing: the disclosure standard and its check (Payment Rails), and fee quotes (Fees & FX). Nothing is saved. */
export const pricingEndpoints = {
  disclosureStandard: () => data(request("GET", "/payment-rails/disclosure-standard", { schema: disclosureStandardSchema })),
  checkDisclosure: (body: { channel: string; disclosure: Record<string, string> }) =>
    data(request("POST", "/payment-rails/disclosure/validate", { schema: disclosureCheckSchema, body })),
  feeQuote: (body: { feeRef: string; amount: number; currency: string; targetCurrency?: string }) =>
    data(request("POST", "/fees-fx/quote", { schema: feeQuoteSchema, body })),
};
