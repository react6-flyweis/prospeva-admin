"use client";

import { ApiError, request, requestFile } from "../client";
import { anySchema, wsCheckSchema, wsLookupSchema, wsRequestResultSchema, wsRequestsPageSchema, wsWorkspaceSchema } from "../schemas";
import { data, enc } from "./core";

/** Body of a workspace request. Every field is optional on a draft; `action` only on create. */
export type WsRequestBody = {
  action?: string;
  record?: string;
  affectedScope?: string;
  requestedOutcome?: string;
  /** YYYY-MM-DD, not in the past, within 12 months. */
  requestedReviewDate?: string;
  checklist?: { recordScopeReviewed: boolean; reasonDocumented: boolean };
  assignedTeam?: string;
  proposedChange?: string;
  reason?: string;
  /** PDF, text, CSV or image, up to 500 KB. */
  attachment?: { name: string; mime: string; contentBase64: string };
  removeAttachment?: boolean;
  /** Create only: also send for review. */
  submit?: boolean;
};

export type WsRequestFilters = { status?: string; action?: string; record?: string; mine?: boolean; page?: number; limit?: number };

const base = (screen: string) => `/${enc(screen)}/workspace`;

/**
 * Workspace side sheet, on every generic screen (Render, Dec 2026). Requests are review records only;
 * 400 lists `data.missing` (checklist boxes as `checklist.<key>`), 404 unknown record, 409 not a draft,
 * 429 more than 20 open drafts on the screen.
 */
export const workspaceEndpoints = {
  /**
   * The action keys a screen's workspace accepts. The server lists them (`data.valid`) when the sheet is
   * asked for without an action; a screen without a workspace (404) has none.
   */
  workspaceActionKeys: async (screen: string): Promise<string[]> => {
    try {
      await request("GET", base(screen), { schema: anySchema });
      return [];
    } catch (e) {
      const valid = e instanceof ApiError && e.data && typeof e.data === "object" ? (e.data as { valid?: unknown }).valid : undefined;
      if (Array.isArray(valid)) return valid.map(String);
      if (e instanceof ApiError && e.status === 404) return [];
      throw e;
    }
  },
  /** 400 without `action` (data.valid lists them) or without a record for a record action. */
  workspace: (screen: string, action: string, record?: string) =>
    data(request("GET", base(screen), { schema: wsWorkspaceSchema, query: { action, record } })),
  /** Empty `q` returns the first records. Ledger Explorer also takes `transaction` (TX-…). */
  workspaceLookup: (screen: string, q: string, action: string, extra: Record<string, string> = {}) =>
    data(request("GET", `${base(screen)}/lookup`, { schema: wsLookupSchema, query: { q, action, ...extra } })).then((d) => d.items),
  /** "Run local scenario check": validates only, saves and sends nothing. */
  workspaceCheck: (screen: string, body: WsRequestBody) => data(request("POST", `${base(screen)}/check`, { schema: wsCheckSchema, body })),
  workspaceRequests: (screen: string, f: WsRequestFilters = {}) =>
    data(request("GET", `${base(screen)}/requests`, { schema: wsRequestsPageSchema, query: { ...f, mine: f.mine ? "true" : undefined } })),
  workspaceRequest: (screen: string, ref: string) =>
    data(request("GET", `${base(screen)}/requests/${enc(ref)}`, { schema: wsRequestResultSchema })).then((d) => d.request),
  /** The attachment as raw bytes. */
  workspaceAttachment: (screen: string, ref: string) => requestFile(`${base(screen)}/requests/${enc(ref)}/attachment`),
  /**
   * Save a draft (201). With `submit: true` it also goes for review; a 400 then may still have saved the
   * draft, without returning its reference.
   */
  workspaceCreateRequest: (screen: string, body: WsRequestBody) =>
    request("POST", `${base(screen)}/requests`, { schema: wsRequestResultSchema, body }),
  /** Edit a draft (maker only). */
  workspaceUpdateRequest: (screen: string, ref: string, body: WsRequestBody) =>
    request("PUT", `${base(screen)}/requests/${enc(ref)}`, { schema: wsRequestResultSchema, body }),
  /** Send a draft for review (maker only); returns the request and its approval. */
  workspaceSubmitRequest: (screen: string, ref: string) =>
    request("POST", `${base(screen)}/requests/${enc(ref)}/submit`, { schema: wsRequestResultSchema, body: {} }),
  /** Discard a draft (maker only). It stays listed as Closed. */
  workspaceDeleteRequest: (screen: string, ref: string) => request("DELETE", `${base(screen)}/requests/${enc(ref)}`, { schema: anySchema }),
};
