"use client";

import { request } from "../client";
import { anySchema, approvalDetailSchema, approvalDraftsSchema, approvalPoliciesSchema, approvalPolicyDetailSchema } from "../schemas";
import { data, enc } from "./core";

/** Approvals: one decision per required function; the maker never decides their own request. */
export const approvalEndpoints = {
  approval: (ref: string) => data(request("GET", `/approvals/${enc(ref)}`, { schema: approvalDetailSchema })),
  decideApproval: (ref: string, body: { decision: "approve" | "reject"; note: string }) =>
    request("POST", `/approvals/${enc(ref)}/decision`, { schema: anySchema, body }),
  /** Runs an approved request's effect (when it doesn't run automatically). */
  executeApproval: (ref: string) => request("POST", `/approvals/${enc(ref)}/execute`, { schema: anySchema, body: {} }),
  /** The maker withdraws an open request. */
  withdrawApproval: (ref: string) => request("POST", `/approvals/${enc(ref)}/withdraw`, { schema: anySchema, body: {} }),
  createApproval: (body: Record<string, unknown>) => request("POST", "/approvals", { schema: anySchema, body }),
  approvalPolicies: () => data(request("GET", "/approvals/policies", { schema: approvalPoliciesSchema })),
  approvalPolicy: (key: string) => data(request("GET", `/approvals/policies/${enc(key)}`, { schema: approvalPolicyDetailSchema })),
  approvalDrafts: () => data(request("GET", "/approvals/drafts", { schema: approvalDraftsSchema })),
  submitApprovalDraft: (ref: string) => request("POST", `/approvals/drafts/${enc(ref)}/submit`, { schema: anySchema, body: {} }),
  deleteApprovalDraft: (ref: string) => request("DELETE", `/approvals/drafts/${enc(ref)}`, { schema: anySchema }),
};
