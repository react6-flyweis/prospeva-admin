"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Status } from "@/components/common/display";
import type { AccessRequestStatus } from "@/lib/api/schemas";
import { useAccessRequestStatus, useLanding, useUpdateAccessRequest } from "@/lib/api/queries";
import { accessRequestEditSchema, resumeAccessSchema, type AccessRequestEditValues, type ResumeAccessValues } from "@/lib/forms";
import { FormAlert, TeamField, TextField } from "./form-bits";
import { SubmitDraft } from "./request-access";

/** The request's status as the server words it (`GET /accessRequests/status`). */
function StatusCard({ status }: { status: AccessRequestStatus }) {
  return (
    <div className="my-3 grid gap-1 rounded-md border bg-white p-3 text-sm" role="status">
      <div className="flex flex-wrap items-center gap-2">
        <Status value={status.label || status.status || "Unknown"} />
        {status.status && status.status !== status.label && <span>{status.status}</span>}
      </div>
      {status.message && status.message !== status.status && <p className="m-0">{status.message}</p>}
      {status.team && <p className="m-0 text-muted-foreground">Team: {status.team}</p>}
      {status.workspace && <p className="m-0 text-muted-foreground">{status.workspace}</p>}
    </div>
  );
}

/**
 * Signed out: come back to a saved access request with its reference and resume code. Shows its status,
 * lets the requester change it (blank fields stay as they are) and submit it for review.
 */
export function ResumeAccess({ onBack }: { onBack: () => void }) {
  const [codes, setCodes] = useState<ResumeAccessValues | null>(null);
  const lookup = useAccessRequestStatus();
  const form = useForm<ResumeAccessValues>({ resolver: zodResolver(resumeAccessSchema), defaultValues: { reference: "", resumeCode: "" } });
  const { errors, isSubmitting } = form.formState;
  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await lookup.mutateAsync({ reference: v.reference });
      setCodes(v);
    } catch {
      // Shown below from lookup.error.
    }
  });

  if (codes && lookup.data) return <SavedRequest codes={codes} status={lookup.data} onBack={onBack} onOther={() => setCodes(null)} />;
  return (
    <>
      <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
        <fieldset disabled={isSubmitting} className="contents">
          <TextField id="resume-ref" label="Request reference" autoFocus error={errors.reference} {...form.register("reference")} />
          <TextField id="resume-code" label="Resume code" autoComplete="off" error={errors.resumeCode} {...form.register("resumeCode")} />
          <FormAlert error={lookup.error} />
          <Button type="submit" className="w-full">
            {isSubmitting && <Spinner />}
            Open request
          </Button>
        </fieldset>
      </form>
      {/* Outside the form, so Enter in its email box doesn't open the request. */}
      <StatusByEmail />
    </>
  );
}

/** Lost the codes: the status can still be looked up by the email on the request. */
function StatusByEmail() {
  const [email, setEmail] = useState("");
  const lookup = useAccessRequestStatus();
  return (
    <Collapsible className="mt-3 text-sm">
      <CollapsibleTrigger asChild>
        <Button type="button" variant="link" className="w-full text-muted-foreground">
          Lost the codes? Check the status by email
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="flex gap-2">
          <Input type="email" aria-label="Email on the request" className="min-w-0 flex-1" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="button" variant="outline" disabled={!email.trim() || lookup.isPending} onClick={() => lookup.mutate({ email: email.trim() })}>
            {lookup.isPending && <Spinner />}
            Check
          </Button>
        </div>
        <FormAlert error={lookup.error} />
        {lookup.data && <StatusCard status={lookup.data} />}
      </CollapsibleContent>
    </Collapsible>
  );
}

function SavedRequest({ codes, status, onBack, onOther }: { codes: ResumeAccessValues; status: AccessRequestStatus; onBack: () => void; onOther: () => void }) {
  const teams = useLanding().data?.teams ?? [];
  const update = useUpdateAccessRequest();
  const [submitting, setSubmitting] = useState(false);
  const form = useForm<AccessRequestEditValues>({
    resolver: zodResolver(accessRequestEditSchema),
    defaultValues: { team: status.team ?? "", fullName: "", requestedScope: "", reason: "" },
  });
  const { errors, isSubmitting, isDirty } = form.formState;
  const onSubmit = form.handleSubmit(async (v) => {
    const changes = Object.fromEntries(Object.entries(v).filter(([, x]) => x !== ""));
    try {
      await update.mutateAsync({ ref: codes.reference, body: { ...changes, resumeCode: codes.resumeCode } });
      form.reset(v);
    } catch {
      // Shown below from update.error.
    }
  });

  if (submitting) return <SubmitDraft draft={codes} onBack={onBack} />;
  return (
    <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
      <p className="mt-0 text-sm">
        Request <b className="font-mono">{codes.reference}</b>
      </p>
      <StatusCard status={status} />
      <fieldset disabled={isSubmitting} className="contents">
        <p className="mb-0 text-sm text-muted-foreground">Change what needs changing; blank fields stay as they are.</p>
        <TextField id="edit-name" label="Full name" autoComplete="name" error={errors.fullName} {...form.register("fullName")} />
        <TeamField id="edit-team" control={form.control} name="team" teams={teams} error={errors.team} />
        <TextField id="edit-scope" label="Access needed" error={errors.requestedScope} {...form.register("requestedScope")} />
        <TextField id="edit-reason" label="Reason" multiline error={errors.reason} {...form.register("reason")} />
        <FormAlert error={update.error} />
        {update.isSuccess && !isDirty && (
          <p className="text-sm" role="status">
            {update.data.message || "Changes saved."}
          </p>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          <Button type="submit" variant="outline" disabled={!isDirty}>
            {isSubmitting && <Spinner />}
            Save changes
          </Button>
          <Button type="button" onClick={() => setSubmitting(true)}>
            Submit for review
          </Button>
        </div>
        <Button type="button" variant="link" className="w-full" onClick={onOther}>
          Open another request
        </Button>
      </fieldset>
    </form>
  );
}
