"use client";

import { z } from "zod";
import { ApiError, request, type Method } from "../client";
import {
  aiAnswerSchema,
  aiScreenSchema,
  anySchema,
  controlRecordSchema,
  meSchema,
  overviewSchema,
  paginatedSchema,
  recordDetailSchema,
  screenSchema,
  searchResultSchema,
  sessionTokenSchema,
  shellSchema,
  signinChallengeSchema,
  viewAsUserSearchSchema,
  type ControlRecord,
  type RecordDetail,
  type RecordPage,
  type Screen,
  exportFileSchema,
} from "../schemas";

export const data = <T>(p: Promise<{ data: T }>) => p.then((r) => r.data);
export const enc = encodeURIComponent;

export type RecordQuery = { search?: string; status?: string; group?: string; page?: number; limit?: number };
export type AIAsk = { prompt: string; capability?: string };

/**
 * Screens whose rows don't come from /<slug>/records. Their rows are flat objects,
 * so they are turned into records here; they have no detail route.
 */
const LIST_PATHS: Record<string, string> = {
  approvals: "/approvals/queue",
  "audit-log": "/audit-log/events",
  "roles-access": "/roles-access/roles",
  "view-as-user": "/view-as-user/sessions",
};

/** Server CSV exports for screens whose rows come from LIST_PATHS; the others have none (the table builds the CSV). */
const LIST_EXPORTS: Record<string, string> = { approvals: "/approvals/queue/export" };

/** Generic screens with no `/records/export` (Applications reads "export" as a reference and answers 404); the table builds the CSV. */
const NO_SERVER_EXPORT = new Set(["applications"]);

/** False for screens whose rows have no detail route (see LIST_PATHS). */
export const hasRecordDetail = (slug: string) => !LIST_PATHS[slug];

/** A placeholder record from a search hit or link; the sheet loads the full record by reference. */
export const recordStub = (slug: string, reference: string, title = ""): ControlRecord => ({
  ...controlRecordSchema.parse({ id: `${slug}:${reference}`, reference, title }),
  module: slug,
  hasDetail: hasRecordDetail(slug),
});

const flatRowSchema = z.record(z.unknown());
const scalarOf = (v: unknown) => (v === null || ["string", "number", "boolean"].includes(typeof v) ? (v as string | number | boolean | null) : undefined);

/** A flat list row → record: known fields go to their place, every other scalar becomes a cell. */
export function fromFlatRow(raw: Record<string, unknown>, module: string): ControlRecord {
  const cells: Record<string, string | number | boolean | null> = {};
  for (const [k, v] of Object.entries(raw)) {
    const s = scalarOf(v);
    if (s !== undefined && !["id", "_id", "reference", "status"].includes(k)) cells[k] = s;
  }
  const s = (k: string) => (typeof raw[k] === "string" || typeof raw[k] === "number" ? String(raw[k]) : undefined);
  const id = s("id") ?? s("_id") ?? s("sid") ?? s("key") ?? s("reference") ?? s("seq") ?? "";
  return {
    ...controlRecordSchema.parse({ id, reference: s("reference") ?? s("seq") ?? s("key") ?? id, cells }),
    title: s("title") ?? s("fullName") ?? s("action") ?? "",
    status: s("status") ?? s("outcome"),
    module,
    hasDetail: false,
  };
}

const recordPage = paginatedSchema(controlRecordSchema);
const flatPage = paginatedSchema(flatRowSchema);

/** Plain API functions (no React). Use the hooks in ./queries.ts from components. */
export const coreEndpoints = {
  // ---------------------------------------------------------- auth (two steps: password, then MFA code)
  signin: (identifier: string, password: string) =>
    data(request("POST", "/auth/signin", { schema: signinChallengeSchema, body: { identifier, password }, authed: false })),
  verifyMfa: (challengeToken: string, code: string) =>
    data(request("POST", "/auth/mfa/verify", { schema: sessionTokenSchema, body: { challengeToken, code }, authed: false })),
  /** Sample workspace. Works on Render; aws-dev returns 403 "The demo workspace is disabled." */
  startDemo: () => data(request("POST", "/demo/start", { schema: sessionTokenSchema, body: {}, authed: false })),
  /** Demo sessions: switch the acting identity (actor, requester, reviewer), wipe the demo's changes, or leave. */
  demoActingRole: (role: string) => request("POST", "/demo/actingRole", { schema: anySchema, body: { role } }),
  demoReset: () => request("POST", "/demo/reset", { schema: anySchema, body: {} }),
  demoExit: () => request("POST", "/demo/exit", { schema: anySchema, body: {} }),
  signout: () => request("POST", "/auth/signout", { schema: anySchema, body: {} }),
  me: () => data(request("GET", "/auth/me", { schema: meSchema })),

  // ---------------------------------------------------------- shell
  shell: () => data(request("GET", "/shell", { schema: shellSchema })),
  search: (q: string) => data(request("GET", "/search", { schema: searchResultSchema, query: { q } })),
  viewAsUserSearch: (q: string) => data(request("GET", "/view-as-user/search", { schema: viewAsUserSearchSchema, query: { q } })),

  // ---------------------------------------------------------- screens
  overview: () => data(request("GET", "/overview", { schema: overviewSchema })),
  async screen(slug: string): Promise<Screen> {
    const s = await data(request("GET", `/${slug}`, { schema: screenSchema }));
    return {
      ...s,
      slug: s.slug || slug,
      // Applications sends counts per status and a rule instead of metrics and panels.
      metrics: s.metrics.length ? s.metrics : Object.entries(s.counts ?? {}).map(([label, n]) => ({ label, value: String(n) })),
      panels: s.rule && !s.panels.rule ? { ...s.panels, rule: { title: "Approval rule", text: s.rule } } : s.panels,
    };
  },
  aiScreen: () => data(request("GET", "/prospeva-ai", { schema: aiScreenSchema })),
  aiAsk: (body: AIAsk) => data(request("POST", "/prospeva-ai/ask", { schema: aiAnswerSchema, body })),

  /** True when the screen's rows can be exported by the server (all rows matching the filters, or picked refs). */
  hasServerExport: (slug: string) => !NO_SERVER_EXPORT.has(slug) && (!LIST_PATHS[slug] || !!LIST_EXPORTS[slug]),
  /** GET /<slug>/records/export: every row matching the search, status and group. */
  exportRecords: (slug: string, query: Omit<RecordQuery, "page" | "limit"> = {}) =>
    data(request("GET", LIST_EXPORTS[slug] ?? `/${slug}/records/export`, { schema: exportFileSchema, query })),
  /** POST /<slug>/records/export: the picked rows only. */
  exportSelectedRecords: (slug: string, refs: string[], group?: string) =>
    data(request("POST", `/${slug}/records/export`, { schema: exportFileSchema, body: { refs, format: "csv", group } })),
  async records(slug: string, query: RecordQuery = {}): Promise<RecordPage> {
    const list = LIST_PATHS[slug];
    if (list) {
      const r = await data(request("GET", list, { schema: flatPage, query }));
      return { ...r, docs: r.docs.map((x) => fromFlatRow(x, slug)) };
    }
    const r = await data(request("GET", `/${slug}/records`, { schema: recordPage, query }));
    return { ...r, docs: r.docs.map((x) => ({ ...x, module: slug, hasDetail: true })) };
  },
  async record(slug: string, ref: string): Promise<RecordDetail> {
    const r = await data(request("GET", `/${slug}/records/${enc(ref)}`, { schema: recordDetailSchema }));
    return { ...r, record: { ...r.record, module: slug, hasDetail: true } };
  },

  // ---------------------------------------------------------- writes
  /** Row action. 202 = sent for maker-checker approval; `data.result` holds any output (e.g. viewRoute). */
  recordAction: (slug: string, ref: string, action: string, body: { note?: string }) =>
    request("POST", `/${slug}/records/${enc(ref)}/actions/${enc(action)}`, { schema: anySchema, body }),
  screenAction: (slug: string, action: string, body: Record<string, unknown> = {}) =>
    request("POST", `/${slug}/actions/${enc(action)}`, { schema: anySchema, body }),
  toggle: (slug: string, key: string, enabled: boolean) =>
    request("PATCH", `/${slug}/toggles/${enc(key)}`, { schema: anySchema, body: { enabled } }),

  /** Runs a screen action of kind "route", e.g. "POST /reports/run". Paths with :params can't run from the screen. */
  route(route: string, body: Record<string, unknown> = {}) {
    const m = /^(GET|POST|PUT|PATCH|DELETE)\s+(\/\S*)$/.exec(route.trim());
    if (!m || m[2].includes("/:")) throw new ApiError(`This action can't run from here (${route}).`, 0);
    const [path, qs] = m[2].split("?");
    const query = Object.fromEntries(new URLSearchParams(qs ?? ""));
    const method = m[1] as Method;
    return request(method, path, { schema: anySchema, query, body: method === "GET" ? undefined : body });
  },
};
