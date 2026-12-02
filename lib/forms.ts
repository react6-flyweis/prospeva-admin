import { z } from "zod";
import type { ActionField, RowAction } from "./api/schemas";

// Form schemas (React Hook Form + zodResolver).

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your email or username."),
  password: z.string().min(1, "Enter your password."),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const mfaSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app."),
});
export type MfaValues = z.infer<typeof mfaSchema>;

/** Row action form: the action comes from the row's `actions`; a note is required when that action says so. */
export const recordActionSchema = (actions: RowAction[]) =>
  z
    .object({ action: z.string().min(1, "Pick an action."), note: z.string().trim().max(1000) })
    .superRefine((v, ctx) => {
      if (actions.find((a) => a.key === v.action)?.requiresNote && v.note.length < 3)
        ctx.addIssue({ code: "custom", path: ["note"], message: "This action needs a note for the audit log." });
    });
export type RecordActionValues = { action: string; note: string };

/** Screen action form: one text field per workflow field, plus an optional note. */
export const screenActionFormSchema = (fields: ActionField[]) =>
  z.object({
    note: z.string().trim().max(1000),
    fields: z.object(
      Object.fromEntries(
        fields.map((f) => [f.key, f.required ? z.string().trim().min(1, `Enter ${f.label.toLowerCase()}.`) : z.string().trim()]),
      ),
    ),
  });
export type ScreenActionValues = { note: string; fields: Record<string, string> };

export const searchSchema = z.object({
  search: z.string().trim().min(2, "Enter at least 2 characters."),
});
export type SearchValues = z.infer<typeof searchSchema>;
