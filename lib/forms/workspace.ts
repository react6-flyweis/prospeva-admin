import { z } from "zod";
import type { WsField } from "@/lib/api/schemas";
import type { FcAttachment } from "@/lib/feature-configure";
import { dateBounds, type WsValues } from "@/lib/workspace";

// Workspace side sheet: a review request on any screen.

/**
 * "draft" needs at least one field; "submit" (and the local check) needs every required field, both
 * checklist boxes, and a record when the action takes one. Limits apply to both.
 */
export const wsRequestFormSchema = (
  intent: "draft" | "submit",
  fields: WsField[],
  checklist: { key: string }[],
  opts: { needsRecord: boolean; hasSavedAttachment: boolean },
) =>
  z
    .object({
      record: z.string().trim(),
      text: z.record(z.string()),
      checklist: z.record(z.boolean()),
      attachment: z.custom<FcAttachment | null>(),
      removeAttachment: z.boolean(),
    })
    .superRefine((v, ctx) => {
      for (const f of fields) {
        const value = (v.text[f.key] ?? "").trim();
        const path = ["text", f.key];
        if (f.maxLength && value.length > f.maxLength) ctx.addIssue({ code: "custom", path, message: `Use at most ${f.maxLength} characters.` });
        if (intent === "submit" && f.required && !value) ctx.addIssue({ code: "custom", path, message: `Enter ${f.label.toLowerCase()}.` });
        if (f.type === "date" && value) {
          const { min, max } = dateBounds(f);
          if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < min || value > max)
            ctx.addIssue({ code: "custom", path, message: "Pick a date from today up to 12 months ahead." });
        }
        if (f.options.length && value && !f.options.includes(value)) ctx.addIssue({ code: "custom", path, message: "Pick an option from the list." });
      }
      if (intent === "submit") {
        if (opts.needsRecord && !v.record) ctx.addIssue({ code: "custom", path: ["record"], message: "Select the record this request is about." });
        for (const c of checklist)
          if (!v.checklist[c.key]) ctx.addIssue({ code: "custom", path: ["checklist", c.key], message: "Confirm this before sending for review." });
      } else {
        const any =
          !!v.record ||
          Object.values(v.text).some((t) => t.trim()) ||
          Object.values(v.checklist).some(Boolean) ||
          !!v.attachment ||
          (opts.hasSavedAttachment && !v.removeAttachment);
        if (!any) ctx.addIssue({ code: "custom", path: ["root"], message: "Fill in at least one field to save a draft." });
      }
    }) satisfies z.ZodType<WsValues>;
