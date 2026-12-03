import { z } from "zod";

// Account Restrictions forms.

const NOTE_MIN = 10;
const longText = (what: string) => z.string().trim().min(NOTE_MIN, `Enter ${what} of at least ${NOTE_MIN} characters.`).max(2000, "Use at most 2000 characters.");

/** Request a restriction. Dates are `datetime-local` values in the user's time; blank = on approval / no expiry. */
export const restrictionRequestSchema = z
  .object({
    userType: z.string().min(1, "Pick a user type."),
    accountRef: z.string().min(1, "Pick an account."),
    scope: z.string().min(1, "Pick what to restrict."),
    reasonCategory: z.string().min(1, "Pick a reason category."),
    reason: longText("a reason and case or evidence reference"),
    effectiveAt: z.string(),
    expiresAt: z.string(),
    attested: z.boolean().refine((v) => v, "Confirm the impact before submitting."),
  })
  .superRefine((v, ctx) => {
    const from = v.effectiveAt ? Date.parse(v.effectiveAt) : Date.now();
    if (v.expiresAt && Date.parse(v.expiresAt) <= from) ctx.addIssue({ code: "custom", path: ["expiresAt"], message: "The expiry must be after the effective date." });
  });
export type RestrictionRequestValues = z.infer<typeof restrictionRequestSchema>;

/** Approve or reject a pending restriction or restoration. */
export const restrictionReviewSchema = z.object({ note: longText("review notes") });
export type RestrictionReviewValues = z.infer<typeof restrictionReviewSchema>;

/** Ask to restore an Active or Scheduled restriction. */
export const restrictionRestoreSchema = z.object({
  reason: longText("the reason for restoring"),
  evidenceRef: z.string().trim().max(100),
});
export type RestrictionRestoreValues = z.infer<typeof restrictionRestoreSchema>;
