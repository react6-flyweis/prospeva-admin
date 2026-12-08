import { z } from "zod";

// Staff account forms. The password policy matches the server's.

/** The server's password policy, one rule per line; the strength meter ticks them off as the user types. */
export const PASSWORD_RULES = [
  { label: "At least 12 characters", message: "Use at least 12 characters.", test: (v: string) => v.length >= 12 },
  { label: "An upper-case letter", message: "Include an upper-case letter.", test: (v: string) => /[A-Z]/.test(v) },
  { label: "A lower-case letter", message: "Include a lower-case letter.", test: (v: string) => /[a-z]/.test(v) },
  { label: "A number", message: "Include a number.", test: (v: string) => /\d/.test(v) },
  { label: "A symbol", message: "Include a symbol.", test: (v: string) => /[^A-Za-z0-9]/.test(v) },
] as const;

const newPassword = z.string().superRefine((v, ctx) => {
  const failed = PASSWORD_RULES.find((r) => !r.test(v));
  if (failed) ctx.addIssue({ code: "custom", message: failed.message });
});

const confirmMatches = <T extends { newPassword: string; confirmPassword: string }>(v: T, ctx: z.RefinementCtx) => {
  if (v.newPassword !== v.confirmPassword) ctx.addIssue({ code: "custom", path: ["confirmPassword"], message: "The passwords don't match." });
};

export const forgotPasswordSchema = z.object({ identifier: z.string().trim().min(1, "Enter your email or username.") });
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

/** Password reset, step 2: the emailed code. The API checks it together with the new password. */
export const resetCodeSchema = z.object({ code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code you were sent.") });
export type ResetCodeValues = z.infer<typeof resetCodeSchema>;

/** Password reset, step 3: the new password, twice. */
export const resetPasswordSchema = z.object({ newPassword, confirmPassword: z.string() }).superRefine(confirmMatches);
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1, "Enter your current password."), newPassword, confirmPassword: z.string() })
  .superRefine((v, ctx) => {
    confirmMatches(v, ctx);
    if (v.newPassword && v.newPassword === v.currentPassword) ctx.addIssue({ code: "custom", path: ["newPassword"], message: "Choose a different password." });
  });
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

