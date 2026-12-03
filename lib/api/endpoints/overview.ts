"use client";

import { request } from "../client";
import { moneyMovementSchema } from "../schemas";
import { data } from "./core";

export const overviewEndpoints = {
  /** `ALL` gives LRD-equivalent millions. */
  moneyMovement: (currency: string) => data(request("GET", "/overview/money-movement", { schema: moneyMovementSchema, query: { currency } })),
};
