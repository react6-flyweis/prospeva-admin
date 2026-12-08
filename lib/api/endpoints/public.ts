"use client";

import { request } from "../client";
import {
  accessRequestCreatedSchema,
  accessRequestStatusSchema,
  anySchema,
  healthSchema,
  landingSchema,
  refreshSchema,
  registerResultSchema,
  usernameAvailabilitySchema,
} from "../schemas";
import { data, enc } from "./core";

export type AccessRequestBody = { team: string; fullName: string; email: string; reason: string; requestedScope: string };
export type RegisterBody = {
  fullName: string;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
  team: string;
  invitationRef?: string;
};

const open = { authed: false } as const;

/** Signed-out routes (no bearer token), plus the signed-in data refresh. */
export const publicEndpoints = {
  health: () => data(request("GET", "/health", { schema: healthSchema, ...open })),
  landing: () => data(request("GET", "/public/landing", { schema: landingSchema, ...open })),

  // ---------------------------------------------------------- access requests (draft, resume with the code, submit)
  createAccessRequest: (body: AccessRequestBody) => data(request("POST", "/accessRequests", { schema: accessRequestCreatedSchema, body, ...open })),
  /** By reference or by email; "No request submitted" when nothing matches. */
  accessRequestStatus: (query: { reference?: string; email?: string }) =>
    data(request("GET", "/accessRequests/status", { schema: accessRequestStatusSchema, query, ...open })),
  updateAccessRequest: (ref: string, body: Partial<AccessRequestBody> & { resumeCode: string }) =>
    request("PUT", `/accessRequests/${enc(ref)}`, { schema: anySchema, body, ...open }),
  submitAccessRequest: (ref: string, resumeCode: string) =>
    request("POST", `/accessRequests/${enc(ref)}/submit`, { schema: anySchema, body: { resumeCode }, ...open }),

  // ---------------------------------------------------------- self-registration (/signup with an invitation; /register without one, behind SIGNUP_ENABLED)
  usernameAvailability: (username: string) =>
    data(request("GET", "/auth/usernameAvailability", { schema: usernameAvailabilitySchema, query: { username }, ...open })),
  acceptInvitation: (ref: string) => request("POST", `/invitations/${enc(ref)}/accept`, { schema: anySchema, body: {}, ...open }),
  register: (body: RegisterBody) => data(request("POST", "/auth/register", { schema: registerResultSchema, body, ...open })),
  verifyEmail: (identifier: string, code: string) => request("POST", "/auth/verifyEmail", { schema: anySchema, body: { identifier, code }, ...open }),
  resendCode: (identifier: string) => request("POST", "/auth/resendCode", { schema: anySchema, body: { identifier }, ...open }),

  /** Signed in: the server's data refresh ("Sample refresh: 07:06:47 UTC"). */
  refresh: () => request("POST", "/refresh", { schema: refreshSchema, body: {} }),
};
