"use client";

import { request } from "../client";
import { anySchema, employerCorrectionsSchema, employerDetailSchema, employerDirectorySchema, employerInvitationsSchema, employerSyncSchema } from "../schemas";
import { data, enc } from "./core";

/** Employers: the employer directory, event sync health, attendance corrections and employer invitations. */
export const employersEndpoints = {
  employerDirectory: (p: number) => data(request("GET", "/employers/directory", { schema: employerDirectorySchema, query: { page: p } })),
  employer: (id: string) => data(request("GET", `/employers/directory/${enc(id)}`, { schema: employerDetailSchema })),
  employerSync: () => data(request("GET", "/employers/sync-status", { schema: employerSyncSchema })),
  employerCorrections: (p: number) => data(request("GET", "/employers/corrections", { schema: employerCorrectionsSchema, query: { page: p } })),
  /** One open correction per event (409 otherwise). */
  proposeCorrection: (body: { eventRef: string; proposedChange: string; reason: string; evidence?: string }) =>
    request("POST", "/employers/corrections", { schema: anySchema, body }),
  approveCorrection: (ref: string) => request("POST", `/employers/corrections/${enc(ref)}/approve`, { schema: anySchema, body: {} }),
  rejectCorrection: (ref: string, note: string) => request("POST", `/employers/corrections/${enc(ref)}/reject`, { schema: anySchema, body: { note } }),
  employerInvitations: (p: number) => data(request("GET", "/employers/invitations", { schema: employerInvitationsSchema, query: { page: p } })),
  /** 409 when an open invitation already exists for the email. */
  inviteEmployer: (body: { companyName: string; contactName: string; contactEmail: string; expectedEmployees?: number }) =>
    request("POST", "/employers/invitations", { schema: anySchema, body }),
};
