"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useAcceptInvitation, useLanding, useRegister, useResendCode, useUsernameAvailability, useVerifyEmail } from "@/lib/api/queries";
import {
  invitationSchema,
  registerFormSchema,
  verifyEmailSchema,
  type InvitationValues,
  type RegisterFormValues,
  type VerifyEmailValues,
} from "@/lib/forms";
import { useDebounced } from "@/lib/use-debounced";
import { CodeInput } from "./code-input";
import { FormAlert, TeamField, TextField } from "./form-bits";
import { markMissing } from "./request-access";

type Step = { kind: "invitation" } | { kind: "account"; invitationRef?: string } | { kind: "verify"; username: string; accessRequestRef?: string } | { kind: "done"; accessRequestRef?: string };

/**
 * Self-registration: accept a staff invitation, create the account, verify the email. With
 * `invitation={false}` (/register, only when SIGNUP_ENABLED) it starts at the account step.
 * The account gets no admin role until its access request is approved.
 */
export function SignUp({ invitation, onBack }: { invitation: boolean; onBack: () => void }) {
  const [step, setStep] = useState<Step>(invitation ? { kind: "invitation" } : { kind: "account" });
  if (step.kind === "invitation") return <InvitationStep onNext={(invitationRef) => setStep({ kind: "account", invitationRef })} />;
  if (step.kind === "account")
    return (
      <AccountStep
        invitationRef={step.invitationRef}
        onCreated={(username, accessRequestRef) => setStep({ kind: "verify", username, accessRequestRef })}
      />
    );
  if (step.kind === "verify") return <VerifyStep username={step.username} onDone={() => setStep({ kind: "done", accessRequestRef: step.accessRequestRef })} />;
  return (
    <div>
      <p role="status">Your email is verified.</p>
      <p className="text-sm text-muted-foreground">
        Your account can sign in once its access request{step.accessRequestRef ? ` (${step.accessRequestRef})` : ""} is approved.
      </p>
      <Button className="w-full" onClick={onBack}>
        Back to sign in
      </Button>
    </div>
  );
}

/** Step 1: the invitation reference from the staff invitation email, accepted before the account is made. */
function InvitationStep({ onNext }: { onNext: (invitationRef: string) => void }) {
  const accept = useAcceptInvitation();
  const form = useForm<InvitationValues>({ resolver: zodResolver(invitationSchema), defaultValues: { invitationRef: "" } });
  const { errors, isSubmitting } = form.formState;
  const onSubmit = form.handleSubmit(async ({ invitationRef }) => {
    try {
      await accept.mutateAsync(invitationRef);
      onNext(invitationRef);
    } catch {
      // Shown below from accept.error.
    }
  });
  return (
    <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting} className="contents">
        <TextField
          id="signup-invitation"
          label="Invitation reference"
          help="From your staff invitation email."
          autoFocus
          error={errors.invitationRef}
          {...form.register("invitationRef")}
        />
        <FormAlert error={accept.error} />
        <Button type="submit" className="w-full">
          {isSubmitting && <Spinner />}
          Continue
        </Button>
      </fieldset>
    </form>
  );
}

/** Whether the username is free, checked as it is typed. */
function UsernameHint({ username }: { username: string }) {
  const debounced = useDebounced(username.trim(), 400);
  const res = useUsernameAvailability(/^[A-Za-z0-9._]{3,30}$/.test(debounced) ? debounced : "");
  if (!res.data || res.data.username !== username.trim()) return null;
  const ok = res.data.valid && res.data.available;
  return (
    // A span: it sits inside the field's description paragraph.
    <span className={`mt-1 block text-xs ${ok ? "text-[#087a46]" : "text-[#c52b3b]"}`} role="status">
      {ok ? "Available." : res.data.message || "This username is taken."}
    </span>
  );
}

/** Step 2: the account itself. */
function AccountStep({ invitationRef, onCreated }: { invitationRef?: string; onCreated: (username: string, accessRequestRef?: string) => void }) {
  const landing = useLanding().data;
  const register = useRegister();
  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { fullName: "", email: "", username: "", team: "", newPassword: "", confirmPassword: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const username = useWatch({ control: form.control, name: "username" });
  const onSubmit = form.handleSubmit(async (v) => {
    try {
      const r = await register.mutateAsync({
        fullName: v.fullName,
        email: v.email,
        username: v.username,
        team: v.team,
        password: v.newPassword,
        confirmPassword: v.confirmPassword,
        invitationRef,
      });
      onCreated(v.username, r.accessRequestRef);
    } catch (e) {
      markMissing(e, form.setError, ["fullName", "email", "username", "team"]);
    }
  });
  return (
    <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting} className="contents">
        {invitationRef && (
          <p className="mt-0 text-sm" role="status">
            Invitation <b className="font-mono">{invitationRef}</b> accepted.
          </p>
        )}
        <TextField id="signup-name" label="Full name" autoComplete="name" autoFocus error={errors.fullName} {...form.register("fullName")} />
        <TextField id="signup-email" label="Work email" type="email" autoComplete="email" error={errors.email} {...form.register("email")} />
        <TextField
          id="signup-username"
          label="Username"
          autoComplete="username"
          help={
            <>
              {landing?.usernameRule ?? "3–30 letters, numbers, dots or underscores."}
              <UsernameHint username={username} />
            </>
          }
          error={errors.username}
          {...form.register("username")}
        />
        <TeamField id="signup-team" control={form.control} name="team" teams={landing?.teams ?? []} error={errors.team} />
        <TextField
          id="signup-password"
          label="Password"
          type="password"
          autoComplete="new-password"
          help={landing?.signin.passwordRule ?? "At least 12 characters, with upper- and lower-case letters, a number and a symbol."}
          error={errors.newPassword}
          {...form.register("newPassword")}
        />
        <TextField
          id="signup-confirm"
          label="Repeat the password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword}
          {...form.register("confirmPassword")}
        />
        <FormAlert error={register.error} />
        <Button type="submit" className="w-full">
          {isSubmitting && <Spinner />}
          Create account
        </Button>
      </fieldset>
    </form>
  );
}

/** Step 3: the code emailed to the new account. */
function VerifyStep({ username, onDone }: { username: string; onDone: () => void }) {
  const verify = useVerifyEmail();
  const resend = useResendCode();
  const form = useForm<VerifyEmailValues>({ resolver: zodResolver(verifyEmailSchema), defaultValues: { code: "" } });
  const { errors, isSubmitting } = form.formState;
  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await verify.mutateAsync({ identifier: username, code: v.code });
      onDone();
    } catch {
      // Shown below from verify.error.
    }
  });
  return (
    <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting} className="contents">
        <p className="mt-0 text-sm" role="status">
          We sent a 6-digit code to the email for <b>{username}</b>.
        </p>
        <Field className="form-field" data-invalid={!!errors.code}>
          <FieldLabel htmlFor="signup-code" className="font-normal">
            Email code
          </FieldLabel>
          <Controller
            control={form.control}
            name="code"
            render={({ field }) => (
              <CodeInput id="signup-code" autoFocus invalid={!!errors.code} value={field.value} onChange={field.onChange} onBlur={field.onBlur} onComplete={() => onSubmit()} />
            )}
          />
          <FieldError className="form-error" errors={[errors.code]} />
        </Field>
        <FormAlert error={verify.error ?? resend.error} />
        {resend.isSuccess && (
          <p className="text-sm" role="status">
            {resend.data.message || "A new code was sent."}
          </p>
        )}
        <Button type="submit" className="w-full">
          {isSubmitting && <Spinner />}
          Verify email
        </Button>
        <Button type="button" variant="link" className="w-full" disabled={resend.isPending} onClick={() => resend.mutate(username)}>
          {resend.isPending && <Spinner />}
          Send a new code
        </Button>
      </fieldset>
    </form>
  );
}
