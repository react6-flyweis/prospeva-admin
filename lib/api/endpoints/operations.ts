"use client";

import { request } from "../client";
import { opsCaseDetailSchema, opsCasesSchema, opsHubSchema } from "../schemas";
import { data, enc } from "./core";

export type OpsCaseQuery = { kind?: string; status?: string; search?: string; page?: number };

/** Operations Center case queue (Render, Dec 2026). "All" in kind or status means no filter. */
export const operationsEndpoints = {
  opsHub: () => data(request("GET", "/operations", { schema: opsHubSchema })),
  opsCases: (q: OpsCaseQuery = {}) =>
    data(
      request("GET", "/operations/cases", {
        schema: opsCasesSchema,
        query: { ...q, kind: q.kind === "All" ? undefined : q.kind, status: q.status === "All" ? undefined : q.status },
      }),
    ),
  opsCase: (ref: string) => data(request("GET", `/operations/cases/${enc(ref)}`, { schema: opsCaseDetailSchema })),
};
