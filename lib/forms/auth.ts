import { z } from "zod";

// Staff account forms. The password policy matches the server's.

const newPassword = z
  .string()
  .min(12, "Use at least 12 characters.")
  .regex(/[A-Z]/, "Include an upper-case letter.")
  .regex(/[a-z]/, "Include a lower-case letter.")
  .regex(/\d/, "Include a number.")
  .regex(/[^A-Za-z0-9]/, "Include a symbol.");

const confirmMatches = <T extends { newPassword: string; confirmPassword: string }>(v: T, ctx: z.RefinementCtx) => {
  if (v.newPassword !== v.confirmPassword) ctx.addIssue({ code: "custom", path: ["confirmPassword"], message: "The passwords don't match." });
};

export const forgotPasswordSchema = z.object({ identifier: z.string().trim().min(1, "Enter your email or username.") });
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code you were sent."),
    newPassword,
    confirmPassword: z.string(),
  })
  .superRefine(confirmMatches);
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1, "Enter your current password."), newPassword, confirmPassword: z.string() })
  .superRefine((v, ctx) => {
    confirmMatches(v, ctx);
    if (v.newPassword && v.newPassword === v.currentPassword) ctx.addIssue({ code: "custom", path: ["newPassword"], message: "Choose a different password." });
  });
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
