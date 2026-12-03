"use client";

import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Panel } from "@/components/common/display";
import { ApiError } from "@/lib/api/client";
import { PAYOUT_KINDS, type PayoutKind } from "@/lib/api/schemas";
import { useCreatePayoutBatch, useFeesAccounts, usePartnerSettlements } from "@/lib/api/queries";
import { payoutBatchFormSchema, type PayoutBatchFormValues } from "@/lib/forms";

const KIND_LABELS: Record<PayoutKind, string> = {
  beneficiary: "Beneficiary funds",
  partner: "Partner share",
  agent: "Agent commission",
  prospevaRevenue: "Prospeva revenue",
};

/** Payees for each kind, from the balances the server reports. Prospeva revenue always pays Prospeva. */
function usePayees(kind: PayoutKind | undefined): string[] {
  const fees = useFeesAccounts("USD");
  const partners = usePartnerSettlements("USD");
  const byKind = (k: string) => fees.data?.accounts.find((a) => a.kind === k)?.byParty.map((p) => p.name) ?? [];
  if (kind === "prospevaRevenue") return ["Prospeva"];
  if (kind === "partner") return partners.data?.partners.map((p) => p.partner) ?? byKind("Partner shares");
  if (kind === "agent") return byKind("Agent shares");
  if (kind === "beneficiary") return byKind("Beneficiary funds");
  return [];
}

/**
 * Prepare a payout batch: it reserves a settled, unreserved balance until a different Treasury checker
 * approves or rejects it. Approval does not send money.
 */
export function PayoutBatchForm({ readOnly }: { readOnly: boolean }) {
  const create = useCreatePayoutBatch();
  const form = useForm<PayoutBatchFormValues>({
    resolver: zodResolver(payoutBatchFormSchema),
    defaultValues: { kind: "prospevaRevenue", payee: "Prospeva", amount: "" },
  });
  const kind = useWatch({ control: form.control, name: "kind" });
  const payees = usePayees(kind);
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await create.mutateAsync({ kind: v.kind, payee: v.payee, amount: Number(v.amount) });
      form.reset({ ...v, amount: "" });
    } catch (e) {
      // 409: more than the available balance; the server says how much is available.
      const available = e instanceof ApiError && e.data && typeof e.data === "object" ? (e.data as { availableUsd?: number }).availableUsd : undefined;
      if (available != null) form.setError("amount", { message: `At most USD ${available.toFixed(2)} is available.` });
      form.setError("root", { message: (e as Error).message });
    }
  });

  return (
    <Panel title="Prepare a payout batch">
      <form className="restriction-form" onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
        <Field data-invalid={!!errors.kind}>
          <FieldLabel htmlFor="pb-kind">Pay out</FieldLabel>
          <Controller
            control={form.control}
            name="kind"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(v) => {
                  field.onChange(v);
                  form.setValue("payee", v === "prospevaRevenue" ? "Prospeva" : "");
                }}
                disabled={readOnly}
              >
                <SelectTrigger id="pb-kind" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYOUT_KINDS.map((k) => (
                    <SelectItem key={k} value={k}>
                      {KIND_LABELS[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldError className="form-error" errors={[errors.kind]} />
        </Field>
        <Field data-invalid={!!errors.payee}>
          <FieldLabel htmlFor="pb-payee">Payee</FieldLabel>
          <Controller
            control={form.control}
            name="payee"
            render={({ field }) => (
              <Select value={field.value || undefined} onValueChange={field.onChange} disabled={readOnly || kind === "prospevaRevenue"}>
                <SelectTrigger id="pb-payee" className="w-full" aria-invalid={!!errors.payee}>
                  <SelectValue placeholder={payees.length ? "Choose a payee" : "No balances to pay"} />
                </SelectTrigger>
                <SelectContent>
                  {payees.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldError className="form-error" errors={[errors.payee]} />
        </Field>
        <Field data-invalid={!!errors.amount}>
          <FieldLabel htmlFor="pb-amount">Amount</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <InputGroupText>USD</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput id="pb-amount" inputMode="decimal" placeholder="0.00" aria-invalid={!!errors.amount} disabled={readOnly} {...form.register("amount")} />
          </InputGroup>
          <FieldDescription>Only settled, unreserved balances can be paid. Pending and reversed collections are excluded.</FieldDescription>
          <FieldError className="form-error" errors={[errors.amount]} />
        </Field>
        {errors.root?.message && (
          <p className="full form-error m-0" role="alert">
            {errors.root.message}
          </p>
        )}
        <div className="full flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={isSubmitting || readOnly}>
            {isSubmitting && <Spinner />}
            Prepare batch for review
          </Button>
          <small>A different Treasury checker must approve it. Approval does not send money.</small>
        </div>
      </form>
    </Panel>
  );
}
