import { z } from "zod";
import { optText } from "./shared";
import { staffSchema } from "./core";

// Staff account: password reset and change, sessions, authenticator enrollment.

/** POST /auth/forgotPassword: always "sent" (it does not reveal whether the account exists). Dev hosts may add the code. */
export const forgotPasswordSchema = z.object({ sent: z.boolean().default(true), devOtp: optText }).passthrough();

/** GET /auth/sessions: the signed-in staff member's sessions. */
export const authSessionsSchema = z.object({
  sessions: z
    .array(
      z.object({
        sid: z.string(),
        current: z.boolean().default(false),
        ip: optText,
        userAgent: optText,
        createdAt: optText,
        lastSeenAt: optText,
        demo: z.boolean().optional(),
      }),
    )
    .default([]),
});
export type AuthSession = z.infer<typeof authSessionsSchema>["sessions"][number];

/** POST /auth/mfa/enroll/start: the secret to add to an authenticator app (never captured live; names guessed). */
export const mfaEnrollStartSchema = z
  .object({ secret: z.string(), otpauthUrl: optText, otpauthUri: optText, uri: optText, issuer: optText, account: optText })
  .passthrough()
  .transform((v) => ({ ...v, otpauthUrl: v.otpauthUrl ?? v.otpauthUri ?? v.uri }));

/** POST /auth/mfa/enroll/confirm: a session when the server signs the user in, otherwise just a confirmation. */
export const mfaEnrollConfirmSchema = z.union([
  z.object({ accessToken: z.string().min(1), staff: staffSchema }).passthrough(),
  z.unknown().transform(() => null),
]);
