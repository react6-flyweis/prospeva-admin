"use client";

import { request } from "../client";
import { anySchema, applicationDetailSchema, portalCandidatesSchema } from "../schemas";
import { data, enc } from "./core";

const base = (ref: string) => `/applications/records/${enc(ref)}`;
const post = (path: string, body: Record<string, unknown> = {}) => request("POST", path, { schema: anySchema, body });

/** Employer & business approvals: verification checks and documents, then approve (two approvers) or reject. */
export const applicationsEndpoints = {
  applicationDetail: (ref: string) => data(request("GET", base(ref), { schema: applicationDetailSchema })),
  portalCandidates: () => data(request("GET", "/applications/portal-candidates", { schema: portalCandidatesSchema })),
  applicationCheck: (ref: string, body: { key: string; passed: boolean; note?: string }) => post(`${base(ref)}/checks`, body),
  applicationDocument: (ref: string, body: { name: string; status: string }) => post(`${base(ref)}/documents`, body),
  requestApplicationDocuments: (ref: string, documents: string[]) => post(`${base(ref)}/request-documents`, { documents }),
  linkPortalUser: (ref: string, userId: string) => post(`${base(ref)}/link-portal-user`, { userId }),
  approveApplication: (ref: string) => post(`${base(ref)}/approve`),
  rejectApplication: (ref: string, note: string) => post(`${base(ref)}/reject`, { note }),
};
