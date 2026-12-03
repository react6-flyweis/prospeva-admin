"use client";

import { request } from "../client";
import {
  exportFileSchema,
  restrictionHistorySchema,
  restrictionOptionsSchema,
  restrictionRegisterSchema,
  restrictionResultSchema,
  restrictionScreenSchema,
} from "../schemas";
import { data, enc } from "./core";

export type RegisterQuery = { search?: string; status?: string; page?: number; limit?: number };

export type RestrictionRequestBody = {
  userType: string;
  accountRef: string;
  scope: string;
  reasonCategory: string;
  reason: string;
  /** ISO time; "" = when approved. */
  effectiveAt: string;
  /** ISO time; "" = no expiry (manual restoration). */
  expiresAt: string;
  attested: boolean;
};

/** Account Restrictions: requests go to independent review; restoring needs a documented request and review too. */
export const restrictionEndpoints = {
  restrictionScreen: () => data(request("GET", "/account-restrictions", { schema: restrictionScreenSchema })),
  restrictionOptions: (userType: string) =>
    data(request("GET", "/account-restrictions/form-options", { schema: restrictionOptionsSchema, query: { userType } })),
  restrictionRegister: (query: RegisterQuery = {}) =>
    data(request("GET", "/account-restrictions/register", { schema: restrictionRegisterSchema, query })),
  restrictionRegisterExport: (query: RegisterQuery = {}) =>
    data(request("GET", "/account-restrictions/register/export", { schema: exportFileSchema, query })),
  restrictionHistory: () => data(request("GET", "/account-restrictions/history", { schema: restrictionHistorySchema })),

  createRestriction: (body: RestrictionRequestBody) =>
    request("POST", "/account-restrictions/requests", { schema: restrictionResultSchema, body }),
  /** Decides a pending restriction or a pending restoration. The requester cannot decide their own. */
  reviewRestriction: (ref: string, body: { decision: "approve" | "reject"; note: string }) =>
    request("POST", `/account-restrictions/requests/${enc(ref)}/review`, { schema: restrictionResultSchema, body }),
  /** Only Active or Scheduled restrictions; opens a restoration review. */
  restoreRestriction: (ref: string, body: { reason: string; evidenceRef?: string }) =>
    request("POST", `/account-restrictions/requests/${enc(ref)}/restore`, { schema: restrictionResultSchema, body }),
};
