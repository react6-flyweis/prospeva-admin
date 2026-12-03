"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { Status } from "@/components/common/display";
import type { Restriction } from "@/lib/api/schemas";
import { useRestoreRestriction, useReviewRestriction } from "@/lib/api/queries";
import { restrictionRestoreSchema, restrictionReviewSchema, type RestrictionRestoreValues, type RestrictionReviewValues } from "@/lib/forms";

const when = (iso?: string) => (iso ? new Date(iso).toLocaleString() : "");
const REVIEWABLE = ["Pending review", "Restoration pending"];
const RESTORABLE = ["Active", "Scheduled"];

/** One register entry: what is restricted, why, its history, and the next step allowed by its status. */
export function RestrictionCard({ restriction: r, readOnly }: { restriction: Restriction; readOnly: boolean }) {
  return (
    <article className="restriction-card">
      <header>
        <div>
          <small>
            {r.reference} · {r.userType} · {r.accountRef}
          </small>
          <h3>{r.accountName || r.accountRef}</h3>
          <b>{r.scope}</b>
        </div>
        <Status value={r.status} />
      </header>
      <p>
        {r.reasonCategory}: {r.reason}
      </p>
      <p>
        Effective: {when(r.effectiveAt ?? r.activatedAt) || "When approved"} · Expires: {when(r.expiresAt) || "No expiry — manual restoration required"}
      </p>
      {r.restoration?.reason && (
        <p>
          Restoration requested by {r.restoration.requestedBy?.name ?? "—"}: {r.restoration.reason}
          {r.restoration.evidenceRef && ` (evidence ${r.restoration.evidenceRef})`}
        </p>
      )}
      {r.isolationNote && <p>{r.isolationNote}</p>}
      <details>
        <summary>Request and review history ({r.history.length})</summary>
        {r.history.map((h, i) => (
          <p key={i}>
            <b>{h.action}</b> · {h.by} · {when(h.at)}
            {h.note && (
              <>
                <br />
                {h.note}
              </>
            )}
          </p>
        ))}
      </details>
      {REVIEWABLE.includes(r.status) && <ReviewForm restriction={r} readOnly={readOnly} />}
      {RESTORABLE.includes(r.status) && <RestoreForm restriction={r} readOnly={readOnly} />}
    </article>
  );
}

/** Approve or reject. The server rejects the requester's own request (maker-checker) and roles without the needed function. */
function ReviewForm({ restriction: r, readOnly }: { restriction: Restriction; readOnly: boolean }) {
  const review = useReviewRestriction();
  const form = useForm<RestrictionReviewValues>({ resolver: zodResolver(restrictionReviewSchema), defaultValues: { note: "" } });
  const { errors, isSubmitting } = form.formState;
  const restoring = r.status === "Restoration pending";
  const id = `rst-review-${r.reference}`;

  const decide = (decision: "approve" | "reject") =>
    form.handleSubmit(async (v) => {
      try {
        await review.mutateAsync({ ref: r.reference, decision, note: v.note });
        form.reset();
      } catch {
        // Toasted by the mutation.
      }
    })();

  return (
    <form onSubmit={(e) => e.preventDefault()} noValidate aria-busy={isSubmitting}>
      <Field data-invalid={!!errors.note}>
        <FieldLabel htmlFor={id}>{restoring ? "Restoration review notes" : "Review notes"}</FieldLabel>
        <Textarea id={id} maxLength={2000} aria-invalid={!!errors.note} disabled={readOnly} {...form.register("note")} />
        <FieldError className="form-error" errors={[errors.note]} />
      </Field>
      <div className="workflow-actions">
        <Button type="button" onClick={() => decide("approve")} disabled={isSubmitting || readOnly}>
          {isSubmitting && review.variables?.decision === "approve" && <Spinner />}
          {restoring ? "Approve restoration" : "Approve restriction"}
        </Button>
        <Button type="button" variant="outline" onClick={() => decide("reject")} disabled={isSubmitting || readOnly}>
          {isSubmitting && review.variables?.decision === "reject" && <Spinner />}
          {restoring ? "Reject restoration" : "Reject request"}
        </Button>
      </div>
    </form>
  );
}

function RestoreForm({ restriction: r, readOnly }: { restriction: Restriction; readOnly: boolean }) {
  const restore = useRestoreRestriction();
  const form = useForm<RestrictionRestoreValues>({ resolver: zodResolver(restrictionRestoreSchema), defaultValues: { reason: "", evidenceRef: "" } });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await restore.mutateAsync({ ref: r.reference, reason: v.reason, evidenceRef: v.evidenceRef || undefined });
      form.reset();
    } catch {
      // Toasted by the mutation.
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
      <Field data-invalid={!!errors.reason}>
        <FieldLabel htmlFor={`rst-restore-${r.reference}`}>Reason for restoring</FieldLabel>
        <Textarea id={`rst-restore-${r.reference}`} maxLength={2000} aria-invalid={!!errors.reason} disabled={readOnly} {...form.register("reason")} />
        <FieldError className="form-error" errors={[errors.reason]} />
      </Field>
      <Field>
        <FieldLabel htmlFor={`rst-evidence-${r.reference}`}>Evidence reference (optional)</FieldLabel>
        <Input id={`rst-evidence-${r.reference}`} placeholder="e.g. SUP-7308" disabled={readOnly} {...form.register("evidenceRef")} />
      </Field>
      <div className="workflow-actions">
        <Button type="submit" variant="outline" disabled={isSubmitting || readOnly}>
          {isSubmitting && <Spinner />}
          Request restoration
        </Button>
      </div>
    </form>
  );
}
