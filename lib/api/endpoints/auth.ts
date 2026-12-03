"use client";

import { request } from "../client";
import { anySchema, authSessionsSchema, forgotPasswordSchema, mfaEnrollConfirmSchema, mfaEnrollStartSchema } from "../schemas";
import { data } from "./core";

/** Staff account: password reset (signed out), password change, own sessions, authenticator enrollment. */
export const authEndpoints = {
  forgotPassword: (identifier: string) =>
    data(request("POST", "/auth/forgotPassword", { schema: forgotPasswordSchema, body: { identifier }, authed: false })),
  resetPassword: (body: { identifier: string; code: string; newPassword: string }) =>
    request("POST", "/auth/resetPassword", { schema: anySchema, body, authed: false }),
  /** 403 in the demo workspace. */
  changePassword: (body: { currentPassword: string; newPassword: string }) => request("PUT", "/auth/changePassword", { schema: anySchema, body }),
  authSessions: () => data(request("GET", "/auth/sessions", { schema: authSessionsSchema })),
  mfaEnrollStart: (enrollmentToken: string) =>
    data(request("POST", "/auth/mfa/enroll/start", { schema: mfaEnrollStartSchema, body: { enrollmentToken }, authed: false })),
  mfaEnrollConfirm: (enrollmentToken: string, code: string) =>
    data(request("POST", "/auth/mfa/enroll/confirm", { schema: mfaEnrollConfirmSchema, body: { enrollmentToken, code }, authed: false })),
};
