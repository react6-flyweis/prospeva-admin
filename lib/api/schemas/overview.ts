import { z } from "zod";
import { text } from "./shared";

// Overview: the money-movement panel's own route (Render, Dec 2026).

/** GET /overview/money-movement?currency=ALL|LRD|USD: value moved per day this week, and the mix by type. */
export const moneyMovementSchema = z.object({
  currency: text,
  days: z.array(z.string()).default([]),
  values: z.array(z.number()).default([]),
  unit: text,
  processedLabel: z.string().default("Processed value"),
  processedValue: text,
  change: text,
  mix: z.array(z.object({ label: z.string(), pct: z.number() })).default([]),
});
export type MoneyMovement = z.infer<typeof moneyMovementSchema>;
export const MONEY_CURRENCIES = ["ALL", "LRD", "USD"] as const;
