import { z } from "zod";
import { optText } from "./shared";

// Signed-out routes: health, sign-in page content, access requests, self-registration.

/** GET /health */
export const healthSchema = z.object({ module: optText, time: optText }).passthrough();

/** GET /public/landing: the sign-in page's copy, team choices and rules. Every field has a fallback. */
export const landingSchema = z.object({
  product: z.string().default("Prospeva Admin Control"),
  kicker: optText,
  headline: optText,
  subheadline: optText,
  steps: z.array(z.string()).default([]),
  note: optText,
  welcome: z
    .object({ title: optText, body: optText, linkToApplications: z.object({ label: optText, path: optText }).partial().optional() })
    .partial()
    .default({}),
  signin: z.object({ title: optText, body: optText, passwordRule: optText }).partial().default({}),
  teams: z.array(z.string()).default([]),
  usernameRule: optText,
});
export type Landing = z.infer<typeof landingSchema>;

/** GET /auth/usernameAvailability?username= */
export const usernameAvailabilitySchema = z.object({
  username: z.string().default(""),
  valid: z.boolean().default(false),
  available: z.boolean().default(false),
  message: optText,
});
export type UsernameAvailability = z.infer<typeof usernameAvailabilitySchema>;

/** POST /auth/register: dev hosts add the email code; the account waits on an access request. */
export const registerResultSchema = z.object({ devOtp: optText, accessRequestRef: optText }).passthrough();

/** POST /accessRequests: a draft, resumed later with its reference and resume code. */
export const accessRequestCreatedSchema = z.object({ reference: z.string(), resumeCode: z.string() }).passthrough();
export type AccessRequestCreated = z.infer<typeof accessRequestCreatedSchema>;

/** GET /accessRequests/status?reference= | ?email= ("No request submitted" when nothing matches). */
export const accessRequestStatusSchema = z
  .object({
    status: z.string().default(""),
    label: optText,
    reference: optText,
    team: optText,
    email: optText,
    locked: z.boolean().optional(),
    message: optText,
    workspace: optText,
  })
  .passthrough();
export type AccessRequestStatus = z.infer<typeof accessRequestStatusSchema>;

/** POST /refresh: the server's refresh stamp. */
export const refreshSchema = z.object({ refreshedAt: optText, label: optText });
