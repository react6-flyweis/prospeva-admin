"use client";

import { request } from "../client";
import { anySchema, fcAttachmentSchema, fcChangeImpactSchema, fcChangesSchema, fcLookupSchema, fcRequestResultSchema, fcWorkspaceSchema } from "../schemas";
import { data, enc } from "./core";

/** Body of a Configure request. Every field is optional on a draft; `submit: true` on create also sends it for review. */
export type FcRequestBody = {
  affectedScope?: string;
  requestedOutcome?: string;
  requestedReviewDate?: string;
  checklist?: { recordScopeReviewed: boolean; reasonDocumented: boolean };
  recordRef?: string;
  assignedTeam?: string;
  proposedChange?: string;
  reason?: string;
  attachment?: { name: string; mime: string; contentBase64: string };
  removeAttachment?: boolean;
  submit?: boolean;
};

/** Feature Controls → Configure sheet (aws-dev only). */
export const featureControlsEndpoints = {
  fcWorkspace: (serviceRef: string) =>
    data(request("GET", `/feature-controls/records/${enc(serviceRef)}/workspace`, { schema: fcWorkspaceSchema })),
  fcLookup: (q: string) => data(request("GET", "/feature-controls/lookup", { schema: fcLookupSchema, query: { q } })),
  fcRequest: (ref: string) => data(request("GET", `/feature-controls/requests/${enc(ref)}`, { schema: fcRequestResultSchema })),
  fcAttachment: (ref: string) => data(request("GET", `/feature-controls/requests/${enc(ref)}/attachment`, { schema: fcAttachmentSchema })),
  /** Save draft (FRQ-nnnn, status Draft). */
  fcCreateRequest: (serviceRef: string, body: FcRequestBody) =>
    request("POST", `/feature-controls/records/${enc(serviceRef)}/requests`, { schema: fcRequestResultSchema, body }),
  /** Edit a draft (creator only). */
  fcUpdateRequest: (ref: string, body: FcRequestBody) =>
    request("PUT", `/feature-controls/requests/${enc(ref)}`, { schema: fcRequestResultSchema, body }),
  /** Send for independent review; the body's edits are applied first. 400 lists `data.missing`. */
  fcSubmitRequest: (ref: string, body: FcRequestBody = {}) =>
    request("POST", `/feature-controls/requests/${enc(ref)}/submit`, { schema: fcRequestResultSchema, body }),
  /** Discard a draft (creator only, drafts only). */
  fcDeleteRequest: (ref: string) => request("DELETE", `/feature-controls/requests/${enc(ref)}`, { schema: anySchema }),

  // Staged on/off changes: staging only records the change and its impact; maker-checker approval applies it.
  fcChanges: (p: number) => data(request("GET", "/feature-controls/changes", { schema: fcChangesSchema, query: { page: p } })),
  /** 409 when the service already has a staged change. */
  fcStageChange: (serviceRef: string, body: { enabled: boolean; reason: string; availability?: string }) =>
    request("POST", `/feature-controls/records/${enc(serviceRef)}/stage`, { schema: anySchema, body }),
  fcChangeImpact: (ref: string) => data(request("GET", `/feature-controls/changes/${enc(ref)}/impact`, { schema: fcChangeImpactSchema })),
  fcSubmitChange: (ref: string) => request("POST", `/feature-controls/changes/${enc(ref)}/submit`, { schema: anySchema, body: {} }),
  fcDiscardChange: (ref: string) => request("DELETE", `/feature-controls/changes/${enc(ref)}`, { schema: anySchema }),
};
