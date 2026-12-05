"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ResultView } from "@/components/common/result-view";
import type { ControlRecord, RowAction } from "@/lib/api/schemas";
import { useRecordAction } from "@/lib/api/queries";
import { recordActionSchema, type RecordActionValues } from "@/lib/forms";
import { isObj } from "@/lib/values";
import { SubSheet } from "./sub-sheet";

/**
 * One of the row's actions (filtered by the server for status and role) in a sheet over the record.
 * Some need a note; some go to a second approver. Closes when done, unless the action returned something to show.
 */
export function RecordActionSheet({ open = true, record, action, onClose }: { open?: boolean; record: ControlRecord; action: RowAction; onClose: () => void }) {
  const act = useRecordAction();
  const [result, setResult] = useState<unknown>(null);
  const form = useForm<RecordActionValues>({
    resolver: zodResolver(recordActionSchema([action])),
    defaultValues: { action: action.key, note: "" },
  });
  const { isSubmitting, errors } = form.formState;

  const onSubmit = form.handleSubmit(async (v) => {
    try {
      const r = await act.mutateAsync({ module: record.module, reference: record.reference, action: action.key, label: action.label, note: v.note || undefined });
      // Show what the action returned (e.g. the route details or a sandbox test result).
      const out = isObj(r.data) && "result" in r.data ? r.data.result : null;
      if (out) setResult(out);
      else onClose();
    } catch {
      // The mutation toasts and exposes the error below.
    }
  });

  const description = [action.to && `Moves the status to ${action.to}.`, action.requiresApproval && "A second person must approve it before it takes effect."]
    .filter(Boolean)
    .join(" ");

  return (
    <SubSheet open={open} title={action.label} description={description || record.reference} onClose={() => !isSubmitting && onClose()}>
      {result != null ? (
        <div className="grid gap-4">
          <ResultView value={result} />
          <Button variant="outline" onClick={onClose}>
            Done
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
          <fieldset disabled={isSubmitting} className="contents">
            <Field className="form-field" data-invalid={!!errors.note}>
              <FieldLabel htmlFor="record-note" className="font-normal">
                Note{action.requiresNote ? "" : " (optional)"}
              </FieldLabel>
              <Textarea id="record-note" placeholder="Reason, evidence or context for the audit log" aria-invalid={!!errors.note} {...form.register("note")} />
              <FieldError className="form-error" errors={[errors.note]} />
            </Field>
            {act.error && (
              <p className="form-error" role="alert">
                {act.error.message}
              </p>
            )}
            <Button type="submit">
              {isSubmitting && <Spinner />}
              {isSubmitting ? "Submitting…" : action.label}
            </Button>
          </fieldset>
        </form>
      )}
    </SubSheet>
  );
}
