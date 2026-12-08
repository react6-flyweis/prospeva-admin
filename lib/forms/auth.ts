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

// ---------------------------------------------------------------- signed-out: access requests and self-registration

const requiredText = (message: string, max = 200) => z.string().trim().min(1, message).max(max);
const email = z.string().trim().email("Enter a valid email address.");

/** New access request (POST /accessRequests). */
export const accessRequestFormSchema = z.object({
  team: requiredText("Pick your team."),
  fullName: requiredText("Enter your full name."),
  email,
  requestedScope: requiredText("Say which screens and access you need."),
  reason: z.string().trim().min(10, "Say why you need access (at least 10 characters).").max(1000),
});
export type AccessRequestFormValues = z.infer<typeof accessRequestFormSchema>;

/** Resume a saved request: its reference and the resume code shown when it was saved. */
export const resumeAccessSchema = z.object({
  reference: requiredText("Enter the request reference."),
  resumeCode: requiredText("Enter the resume code."),
});
export type ResumeAccessValues = z.infer<typeof resumeAccessSchema>;

/** Changes to a saved request (PUT /accessRequests/:ref); blanks are left as they are. */
export const accessRequestEditSchema = z.object({
  team: z.string().trim(),
  fullName: z.string().trim().max(200),
  requestedScope: z.string().trim().max(200),
  reason: z.string().trim().max(1000),
});
export type AccessRequestEditValues = z.infer<typeof accessRequestEditSchema>;

/** Staff invitation reference, accepted before the account is created. */
export const invitationSchema = z.object({ invitationRef: requiredText("Enter the reference from your invitation email.", 60) });
export type InvitationValues = z.infer<typeof invitationSchema>;

/** POST /auth/register. The username rule matches the server's ("3–30 letters, numbers, dots or underscores"). */
export const registerFormSchema = z
  .object({
    fullName: requiredText("Enter your full name."),
    email,
    username: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9._]{3,30}$/, "Use 3–30 letters, numbers, dots or underscores."),
    team: requiredText("Pick your team."),
    newPassword,
    confirmPassword: z.string(),
  })
  .superRefine(confirmMatches);
export type RegisterFormValues = z.infer<typeof registerFormSchema>;

/** POST /auth/verifyEmail: the code sent to the new account's email. */
export const verifyEmailSchema = z.object({ code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code from the email.") });
export type VerifyEmailValues = z.infer<typeof verifyEmailSchema>;
