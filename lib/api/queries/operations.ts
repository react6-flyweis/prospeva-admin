"use client";

import { endpoints, type OpsCaseQuery } from "../endpoints";
import { useApiList, useApiRead } from "./core";

// Operations Center case queue. Keys sit under the "operations" module key.

/** The hub (counters and links); also gives the page head its subtitle. */
export const useOpsHub = (enabled = true) => useApiRead("operations", ["hub"], endpoints.opsHub, enabled);

export const useOpsCases = (q: Omit<OpsCaseQuery, "page">, page = 1) =>
  useApiList("operations", `cases:${JSON.stringify(q)}`, (p) => endpoints.opsCases({ ...q, page: p }), page);

export const useOpsCase = (ref: string | undefined) => useApiRead("operations", ["case", ref ?? ""], () => endpoints.opsCase(ref!), !!ref);
