"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { Panel, Status } from "@/components/common/display";
import { SimpleTable } from "@/components/common/simple-table";
import { RecordsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { PayoutBatch } from "@/lib/api/schemas";
import { useDecidePayoutBatch, useMarkBatchPaid, usePayoutBatches } from "@/lib/api/queries";
import { batchDecisionSchema, type BatchDecisionValues } from "@/lib/forms";

type Decision = { batch: PayoutBatch; decision: "approve" | "reject" };

/** Payout batches and their maker-checker steps: Pending approval → Approved → Paid (simulated), or Rejected. */
export function PayoutBatches({ readOnly }: { readOnly: boolean }) {
  const [page, setPage] = useState(1);
  const res = usePayoutBatches({ page, limit: 10 });
  const markPaid = useMarkBatchPaid();
  const [deciding, setDeciding] = useState<Decision | null>(null);
  const d = res.data;

  const actions = (b: PayoutBatch) => {
    if (b.status === "Pending approval")
      return (
        <div className="flex gap-2">
          <Button size="sm" disabled={readOnly} onClick={() => setDeciding({ batch: b, decision: "approve" })}>
            Approve
          </Button>
          <Button size="sm" variant="outline" disabled={readOnly} onClick={() => setDeciding({ batch: b, decision: "reject" })}>
            Reject
          </Button>
        </div>
      );
    if (b.status === "Approved")
      return (
        <Button size="sm" variant="outline" disabled={readOnly || markPaid.isPending} onClick={() => markPaid.mutate(b.reference)}>
          {markPaid.isPending && markPaid.variables === b.reference && <Spinner />}
          Mark paid (simulated)
        </Button>
      );
    return b.decisionNote ? <small>{b.decisionNote}</small> : null;
  };

  return (
    <Panel title={`Payout batches${d ? ` (${d.totalDocs})` : ""}`}>
      {res.error && !d && <ErrorState message={res.error.message} onRetry={() => res.refetch()} />}
      {!d && !res.error && <RecordsSkeleton rows={3} label="Loading batches…" />}
      {d && (
        <SimpleTable
          label="Payout batches"
          rows={d.docs}
          rowKey={(b) => b.reference}
          empty="No payout batches prepared yet."
          columns={[
            { key: "reference", label: "Batch" },
            { key: "kind", label: "Kind" },
            { key: "payee", label: "Payee" },
            { key: "amount", label: "Amount" },
            { key: "status", label: "Status", render: (b) => <Status value={b.status} /> },
            { key: "people", label: "Maker / checker", render: (b) => [b.maker, b.checker].filter(Boolean).join(" / ") || "—" },
            { key: "actions", label: "", render: actions },
          ]}
        />
      )}
      {d && d.totalPages > 1 && (
        <div className="table-pagination">
          <span>{d.summary}</span>
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <Button variant="outline" size="sm" disabled={page >= d.totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}
      {deciding && <DecisionDialog key={deciding.batch.reference + deciding.decision} {...deciding} onClose={() => setDeciding(null)} />}
    </Panel>
  );
}

function DecisionDialog({ batch, decision, onClose }: Decision & { onClose: () => void }) {
  const decide = useDecidePayoutBatch();
  const form = useForm<BatchDecisionValues>({ resolver: zodResolver(batchDecisionSchema), defaultValues: { note: "" } });
  const { errors, isSubmitting } = form.formState;
  const approve = decision === "approve";

  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await decide.mutateAsync({ ref: batch.reference, decision, note: v.note });
      onClose();
    } catch {
      // Toasted by the mutation; the dialog stays open.
    }
  });

  return (
    <Dialog open onOpenChange={(o) => !o && !isSubmitting && onClose()}>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
          <DialogHeader>
            <DialogTitle>
              {approve ? "Approve" : "Reject"} {batch.reference}
            </DialogTitle>
            <DialogDescription>
              {batch.amount} to {batch.payee}. {approve ? "Approval does not send money." : "Rejecting releases the reserved amount."}
            </DialogDescription>
          </DialogHeader>
          <Field className="form-field" data-invalid={!!errors.note}>
            <FieldLabel htmlFor="pb-note">Note</FieldLabel>
            <Textarea id="pb-note" aria-invalid={!!errors.note} {...form.register("note")} />
            <FieldError className="form-error" errors={[errors.note]} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" variant={approve ? "default" : "destructive"} disabled={isSubmitting}>
              {isSubmitting && <Spinner />}
              {approve ? "Approve batch" : "Reject batch"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
