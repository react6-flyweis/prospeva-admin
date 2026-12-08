"use client";

import { useState } from "react";
import { useForm, type FieldValues, type Path, type UseFormSetError } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/client";
import type { AccessRequestCreated } from "@/lib/api/schemas";
import { useCreateAccessRequest, useLanding, useSubmitAccessRequest } from "@/lib/api/queries";
import { accessRequestFormSchema, type AccessRequestFormValues } from "@/lib/forms";
import { FormAlert, TeamField, TextField } from "./form-bits";

/** A 400 may list `data.missing`: mark those fields on the form. */
export function markMissing<T extends FieldValues>(e: unknown, setError: UseFormSetError<T>, keys: readonly string[]) {
  const missing = e instanceof ApiError && e.data && typeof e.data === "object" ? (e.data as { missing?: unknown }).missing : undefined;
  if (Array.isArray(missing)) for (const m of missing) if (keys.includes(String(m))) setError(String(m) as Path<T>, { message: "Required." });
}

/** Reference and resume code of a saved draft, which the requester needs to come back to it. */
export function DraftCodes({ draft }: { draft: AccessRequestCreated }) {
  return (
    <dl className="my-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-md border bg-white p-3 text-sm">
      <dt className="text-muted-foreground">Reference</dt>
      <dd className="m-0 font-mono font-semibold">{draft.reference}</dd>
      <dt className="text-muted-foreground">Resume code</dt>
      <dd className="m-0 font-mono font-semibold">{draft.resumeCode}</dd>
    </dl>
  );
}

/**
 * Signed out: ask for admin access. The request is saved as a draft (reference + resume code), then
 * submitted for independent review. Nothing is granted until a reviewer approves it.
 */
export function RequestAccess({ onBack }: { onBack: () => void }) {
  const [draft, setDraft] = useState<AccessRequestCreated | null>(null);
  return draft ? <SubmitDraft draft={draft} onBack={onBack} /> : <NewRequest onSaved={setDraft} />;
}

function NewRequest({ onSaved }: { onSaved: (d: AccessRequestCreated) => void }) {
  const teams = useLanding().data?.teams ?? [];
  const create = useCreateAccessRequest();
  const form = useForm<AccessRequestFormValues>({
    resolver: zodResolver(accessRequestFormSchema),
    defaultValues: { team: "", fullName: "", email: "", requestedScope: "", reason: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const onSubmit = form.handleSubmit(async (v) => {
    try {
      onSaved(await create.mutateAsync(v));
    } catch (e) {
      markMissing(e, form.setError, Object.keys(v));
    }
  });
  return (
    <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting} className="contents">
        <TextField id="ar-name" label="Full name" autoComplete="name" autoFocus error={errors.fullName} {...form.register("fullName")} />
        <TextField id="ar-email" label="Work email" type="email" autoComplete="email" error={errors.email} {...form.register("email")} />
        <TeamField id="ar-team" control={form.control} name="team" teams={teams} error={errors.team} />
        <TextField
          id="ar-scope"
          label="Access needed"
          help="For example: Payroll Operations (read)."
          error={errors.requestedScope}
          {...form.register("requestedScope")}
        />
        <TextField id="ar-reason" label="Reason" multiline error={errors.reason} {...form.register("reason")} />
        <FormAlert error={create.error} />
        <Button type="submit" className="w-full">
          {isSubmitting && <Spinner />}
          Save request
        </Button>
      </fieldset>
    </form>
  );
}

/** Step 2: the draft is saved; submit it for review now, or come back later with the codes. */
export function SubmitDraft({ draft, onBack }: { draft: AccessRequestCreated; onBack: () => void }) {
  const submit = useSubmitAccessRequest();
  if (submit.isSuccess)
    return (
      <div>
        <p role="status">{submit.data.message || "Your request was submitted for review."}</p>
        <p className="text-sm text-muted-foreground">Keep the reference to check its status. You can sign in once it is approved.</p>
        <DraftCodes draft={draft} />
        <Button className="w-full" onClick={onBack}>
          Back to sign in
        </Button>
      </div>
    );
  return (
    <div>
      <p className="mt-0 text-sm" role="status">
        Your request is saved as a draft. Note the reference and resume code to edit it or check on it later.
      </p>
      <DraftCodes draft={draft} />
      <FormAlert error={submit.error} />
      <Button className="w-full" disabled={submit.isPending} onClick={() => submit.mutate({ ref: draft.reference, resumeCode: draft.resumeCode })}>
        {submit.isPending && <Spinner />}
        Submit for review
      </Button>
      <Button type="button" variant="link" className="w-full" onClick={onBack}>
        Submit later
      </Button>
    </div>
  );
}
