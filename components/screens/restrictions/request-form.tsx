"use client";

import { Controller, useForm, useWatch, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { Panel } from "@/components/common/display";
import { ApiError } from "@/lib/api/client";
import type { RestrictionScreen } from "@/lib/api/schemas";
import { useCreateRestriction, useRestrictionOptions } from "@/lib/api/queries";
import { restrictionRequestSchema, type RestrictionRequestValues } from "@/lib/forms";

const toIso = (local: string) => (local ? new Date(local).toISOString() : "");

/** "Request an account restriction". Scopes and accounts come from form-options for the picked user type. */
export function RestrictionRequestForm({ screen, readOnly }: { screen: RestrictionScreen; readOnly: boolean }) {
  const create = useCreateRestriction();
  const f = screen.form;
  const form = useForm<RestrictionRequestValues>({
    resolver: zodResolver(restrictionRequestSchema),
    defaultValues: { userType: f.userTypes[0] ?? "", accountRef: "", scope: "", reasonCategory: "", reason: "", effectiveAt: "", expiresAt: "", attested: false },
  });
  const userType = useWatch({ control: form.control, name: "userType" });
  const options = useRestrictionOptions(userType);
  const scopes = Array.isArray(options.data?.scopes) ? options.data.scopes : (f.scopesByUserType[userType] ?? []);
  const accounts = options.data?.accounts ?? [];
  const note = f.notes[userType.toLowerCase()];
  const { isSubmitting, errors } = form.formState;

  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await create.mutateAsync({ ...v, effectiveAt: toIso(v.effectiveAt), expiresAt: toIso(v.expiresAt) });
      form.reset({ ...v, reason: "", attested: false, effectiveAt: "", expiresAt: "" });
    } catch (e) {
      // 400 lists the missing fields.
      const missing = e instanceof ApiError && e.data && typeof e.data === "object" ? (e.data as { missing?: unknown }).missing : undefined;
      if (Array.isArray(missing)) for (const m of missing) if (String(m) in v) form.setError(String(m) as keyof RestrictionRequestValues, { message: "Required." });
      form.setError("root", { message: (e as Error).message });
    }
  });

  const pickUserType = (t: string) => {
    form.setValue("userType", t);
    form.setValue("accountRef", "");
    form.setValue("scope", "");
    form.setValue("attested", false);
  };

  return (
    <Panel title="Request an account restriction">
      <form className="restriction-form" onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
        <ChoiceField control={form.control} name="userType" label="User type" choices={f.userTypes} onPick={pickUserType} error={errors.userType?.message} disabled={readOnly} />
        <ChoiceField
          control={form.control}
          name="accountRef"
          label="Account"
          choices={accounts.map((a) => ({ value: a.ref, label: a.label }))}
          placeholder={options.isFetching ? "Loading accounts…" : "Choose an account"}
          error={errors.accountRef?.message}
          disabled={readOnly}
        />
        <ChoiceField control={form.control} name="scope" label="Restriction scope" choices={scopes} error={errors.scope?.message} disabled={readOnly} />
        <ChoiceField control={form.control} name="reasonCategory" label="Reason category" choices={f.reasonCategories} error={errors.reasonCategory?.message} disabled={readOnly} />
        <Field data-invalid={!!errors.effectiveAt}>
          <FieldLabel htmlFor="rst-effective">Effective date (your local time; blank = after approval)</FieldLabel>
          <Input id="rst-effective" type="datetime-local" disabled={readOnly} {...form.register("effectiveAt")} />
          <FieldError className="form-error" errors={[errors.effectiveAt]} />
        </Field>
        <Field data-invalid={!!errors.expiresAt}>
          <FieldLabel htmlFor="rst-expires">Expiry (optional, your local time)</FieldLabel>
          <Input id="rst-expires" type="datetime-local" aria-invalid={!!errors.expiresAt} disabled={readOnly} {...form.register("expiresAt")} />
          <FieldError className="form-error" errors={[errors.expiresAt]} />
        </Field>
        <Field className="full" data-invalid={!!errors.reason}>
          <FieldLabel htmlFor="rst-reason">Reason and case / evidence reference</FieldLabel>
          <Textarea id="rst-reason" maxLength={2000} placeholder="Explain the reason and the supporting case reference." aria-invalid={!!errors.reason} disabled={readOnly} {...form.register("reason")} />
          <FieldError className="form-error" errors={[errors.reason]} />
        </Field>
        {note && <p className="full m-0 text-[13px] text-[#163d78]">{note}</p>}
        <Field className="full" data-invalid={!!errors.attested}>
          <Controller
            control={form.control}
            name="attested"
            render={({ field }) => (
              <label className="flex items-start gap-2 font-normal">
                <Checkbox className="mt-0.5" checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} aria-invalid={!!errors.attested} disabled={readOnly} />
                <span>{f.attestation || "I reviewed the account and scope. Related personal accounts are excluded; no funds will move."}</span>
              </label>
            )}
          />
          <FieldError className="form-error" errors={[errors.attested]} />
        </Field>
        {errors.root?.message && (
          <p className="full form-error m-0" role="alert">
            {errors.root.message}
          </p>
        )}
        <div className="full flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={isSubmitting || readOnly}>
            {isSubmitting && <Spinner />}
            Submit restriction request
          </Button>
          <small>{readOnly ? "Your role can view restrictions but not request them." : f.review}</small>
        </div>
      </form>
    </Panel>
  );
}

type ChoiceFieldProps = {
  control: Control<RestrictionRequestValues>;
  name: "userType" | "accountRef" | "scope" | "reasonCategory";
  label: string;
  choices: (string | { value: string; label: string })[];
  placeholder?: string;
  onPick?: (value: string) => void;
  error?: string;
  disabled?: boolean;
};

function ChoiceField({ control, name, label, choices, placeholder, onPick, error, disabled }: ChoiceFieldProps) {
  const id = `rst-${name}`;
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <Select value={field.value || undefined} onValueChange={onPick ?? field.onChange} disabled={disabled}>
            <SelectTrigger id={id} className="w-full" aria-invalid={!!error}>
              <SelectValue placeholder={placeholder ?? "Choose…"} />
            </SelectTrigger>
            <SelectContent>
              {choices.map((c) => {
                const o = typeof c === "string" ? { value: c, label: c } : c;
                return (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        )}
      />
      {error && <p className="form-error m-0">{error}</p>}
    </Field>
  );
}
