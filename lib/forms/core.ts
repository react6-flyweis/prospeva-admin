import { z } from "zod";
import type { RecordSource } from "@/lib/reference-fields";
import type { ActionField, RowAction } from "@/lib/api/schemas";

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

// ---------------------------------------------------------------- generic dialog form (area screens)

/** One input in an ActionDialog. Values are strings, except checkboxes (booleans); numbers are converted on submit. */
export type DialogField = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "email" | "date" | "month" | "select" | "checkbox" | "file" | "record";
  required?: boolean;
  options?: (string | { value: string; label: string })[];
  placeholder?: string;
  help?: string;
  defaultValue?: string | boolean;
  /** Shortest accepted text (default 3 for required textareas, so notes say something). */
  minLength?: number;
  maxLength?: number;
  /** Record fields: the screen whose records are offered (see RecordPicker). */
  source?: RecordSource;
  /** File fields: allowed MIME types and size limit (defaults: PDF, text, CSV, PNG, JPEG up to 500 KB). */
  file?: { allowed?: string[]; maxBytes?: number };
};
/** A picked file, read as base64 for the API. */
export type DialogFile = { name: string; mime: string; contentBase64: string; size: number };
export type DialogValues = Record<string, string | boolean | DialogFile | null>;

export const dialogFormSchema = (fields: DialogField[]) =>
  z.object(
    Object.fromEntries(
      fields.map((f) => {
        if (f.type === "file") {
          const file = z.custom<DialogFile | null>((v) => v === null || (typeof v === "object" && v !== undefined));
          return [f.key, f.required ? file.refine((v) => v !== null, "Attach a file.") : file];
        }
        if (f.type === "checkbox") return [f.key, f.required ? z.literal(true, { errorMap: () => ({ message: "Confirm this to continue." }) }) : z.boolean()];
        let s = z.string().trim().max(f.maxLength ?? 2000, `Use at most ${f.maxLength ?? 2000} characters.`);
        const min = f.minLength ?? (f.required && f.type === "textarea" ? 3 : f.required ? 1 : 0);
        if (min) s = s.min(min, min > 1 ? `Enter at least ${min} characters.` : `Enter ${f.label.toLowerCase()}.`);
        if (f.type === "email") return [f.key, f.required ? s.email("Enter a valid email address.") : s.email("Enter a valid email address.").or(z.literal(""))];
        if (f.type === "number") return [f.key, s.refine((v) => v === "" || (!Number.isNaN(Number(v)) && Number(v) >= 0), "Enter a number.")];
        return [f.key, s];
      }),
    ),
  );

/** Field values as the API expects them: numbers as numbers, blank optional fields left out. */
export function dialogBody(fields: DialogField[], values: DialogValues): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const v = values[f.key];
    if (f.type === "file") {
      if (v && typeof v === "object") out[f.key] = { name: v.name, mime: v.mime, contentBase64: v.contentBase64 };
    } else if (typeof v === "boolean") out[f.key] = v;
    else if (v !== "" && v !== undefined) out[f.key] = f.type === "number" ? Number(v) : v;
  }
  return out;
}
