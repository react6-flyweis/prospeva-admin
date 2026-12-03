import { z } from "zod";
import { FC_TEXT_FIELDS, reviewDateBounds, type FcAttachment, type FcFieldDef } from "@/lib/feature-configure";

// Feature Controls → Configure sheet.
export type FcRequestValues = {
  affectedScope: string;
  requestedOutcome: string;
  requestedReviewDate: string;
  recordRef: string;
  assignedTeam: string;
  proposedChange: string;
  reason: string;
  checklist: { recordScopeReviewed: boolean; reasonDocumented: boolean };
  /** A newly picked file; null keeps the saved one (unless removeAttachment). */
  attachment: FcAttachment | null;
  removeAttachment: boolean;
};

/**
 * Configure request form. "draft" needs at least one field; "submit" needs every field except
 * recordRef and the attachment, and both checklist boxes. Limits apply to both.
 */
export const fcRequestFormSchema = (intent: "draft" | "submit", fields: FcFieldDef[], opts: { hasSavedAttachment: boolean }) => {
  const { min, max } = reviewDateBounds();
  return z
    .object({
      affectedScope: z.string().trim(),
      requestedOutcome: z.string().trim(),
      requestedReviewDate: z.string().trim(),
      recordRef: z.string().trim(),
      assignedTeam: z.string().trim(),
      proposedChange: z.string().trim(),
      reason: z.string().trim(),
      checklist: z.object({ recordScopeReviewed: z.boolean(), reasonDocumented: z.boolean() }),
      attachment: z.custom<FcAttachment | null>(),
      removeAttachment: z.boolean(),
    })
    .superRefine((v, ctx) => {
      for (const f of fields) {
        const value = v[f.key];
        if (f.maxLength && value.length > f.maxLength) ctx.addIssue({ code: "custom", path: [f.key], message: `Use at most ${f.maxLength} characters.` });
        if (intent === "submit" && f.required && !value) ctx.addIssue({ code: "custom", path: [f.key], message: `Enter ${f.label.toLowerCase()}.` });
      }
      const d = v.requestedReviewDate;
      if (d && (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d < min || d > max))
        ctx.addIssue({ code: "custom", path: ["requestedReviewDate"], message: "Pick a date from yesterday up to 12 months ahead." });
      const teams = fields.find((f) => f.key === "assignedTeam")?.options ?? [];
      if (v.assignedTeam && teams.length && !teams.includes(v.assignedTeam))
        ctx.addIssue({ code: "custom", path: ["assignedTeam"], message: "Pick a team from the list." });
      if (intent === "submit") {
        for (const k of ["recordScopeReviewed", "reasonDocumented"] as const)
          if (!v.checklist[k]) ctx.addIssue({ code: "custom", path: ["checklist", k], message: "Confirm this before sending for review." });
      } else {
        const anyText = FC_TEXT_FIELDS.some((k) => v[k]);
        const anyOther = v.checklist.recordScopeReviewed || v.checklist.reasonDocumented || !!v.attachment || (opts.hasSavedAttachment && !v.removeAttachment);
        if (!anyText && !anyOther) ctx.addIssue({ code: "custom", path: ["root"], message: "Fill in at least one field to save a draft." });
      }
    });
};
