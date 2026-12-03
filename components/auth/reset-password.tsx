"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useForgotPassword, useResetPassword } from "@/lib/api/queries";
import { forgotPasswordSchema, resetPasswordSchema, type ForgotPasswordValues, type ResetPasswordValues } from "@/lib/forms";

/**
 * Signed-out password reset: ask for a code (the server never says whether the account exists),
 * then set a new password with it.
 */
export function ResetPassword({ onBack }: { onBack: () => void }) {
  const [identifier, setIdentifier] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (done)
    return (
      <div>
        <p role="status">Your password was changed. Sign in with the new password.</p>
        <Button className="w-full" onClick={onBack}>
          Sign in
        </Button>
      </div>
    );
  return identifier ? (
    <NewPasswordStep identifier={identifier} onDone={() => setDone(true)} onBack={() => setIdentifier(null)} />
  ) : (
    <RequestCodeStep onSent={setIdentifier} onBack={onBack} />
  );
}

function RequestCodeStep({ onSent, onBack }: { onSent: (identifier: string) => void; onBack: () => void }) {
  const forgot = useForgotPassword();
  const form = useForm<ForgotPasswordValues>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { identifier: "" } });
  const { errors, isSubmitting } = form.formState;
  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await forgot.mutateAsync(v.identifier);
      onSent(v.identifier);
    } catch {
      // Shown below from forgot.error.
    }
  });
  return (
    <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting} className="contents">
        <Field className="form-field" data-invalid={!!errors.identifier}>
          <FieldLabel htmlFor="reset-identifier" className="font-normal">
            Email or username
          </FieldLabel>
          <Input id="reset-identifier" autoComplete="username" autoFocus aria-invalid={!!errors.identifier} {...form.register("identifier")} />
          <FieldError className="form-error" errors={[errors.identifier]} />
        </Field>
        {forgot.error && (
          <p className="form-error" role="alert">
            {forgot.error.message}
          </p>
        )}
        <Button type="submit" className="w-full">
          {isSubmitting && <Spinner />}
          Send a reset code
        </Button>
        <Button type="button" variant="link" className="w-full" onClick={onBack}>
          Back to sign in
        </Button>
      </fieldset>
    </form>
  );
}

function NewPasswordStep({ identifier, onDone, onBack }: { identifier: string; onDone: () => void; onBack: () => void }) {
  const reset = useResetPassword();
  const form = useForm<ResetPasswordValues>({ resolver: zodResolver(resetPasswordSchema), defaultValues: { code: "", newPassword: "", confirmPassword: "" } });
  const { errors, isSubmitting } = form.formState;
  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await reset.mutateAsync({ identifier, code: v.code, newPassword: v.newPassword });
      onDone();
    } catch {
      // Shown below from reset.error.
    }
  });
  return (
    <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting} className="contents">
        <p className="mt-0 text-sm" role="status">
          If an account matches <b>{identifier}</b>, a reset code was sent to it.
        </p>
        <Field className="form-field" data-invalid={!!errors.code}>
          <FieldLabel htmlFor="reset-code" className="font-normal">
            Reset code
          </FieldLabel>
          <Input id="reset-code" inputMode="numeric" autoComplete="one-time-code" autoFocus aria-invalid={!!errors.code} {...form.register("code")} />
          <FieldError className="form-error" errors={[errors.code]} />
        </Field>
        <Field className="form-field" data-invalid={!!errors.newPassword}>
          <FieldLabel htmlFor="reset-new" className="font-normal">
            New password
          </FieldLabel>
          <Input id="reset-new" type="password" autoComplete="new-password" aria-invalid={!!errors.newPassword} {...form.register("newPassword")} />
          <FieldDescription>At least 12 characters, with upper- and lower-case letters, a number and a symbol.</FieldDescription>
          <FieldError className="form-error" errors={[errors.newPassword]} />
        </Field>
        <Field className="form-field" data-invalid={!!errors.confirmPassword}>
          <FieldLabel htmlFor="reset-confirm" className="font-normal">
            Repeat the new password
          </FieldLabel>
          <Input id="reset-confirm" type="password" autoComplete="new-password" aria-invalid={!!errors.confirmPassword} {...form.register("confirmPassword")} />
          <FieldError className="form-error" errors={[errors.confirmPassword]} />
        </Field>
        {reset.error && (
          <p className="form-error" role="alert">
            {reset.error.message}
          </p>
        )}
        <Button type="submit" className="w-full">
          {isSubmitting && <Spinner />}
          Set new password
        </Button>
        <Button type="button" variant="link" className="w-full" onClick={onBack}>
          Send a new code
        </Button>
      </fieldset>
    </form>
  );
}
