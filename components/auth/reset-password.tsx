"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useForgotPassword, useResetPassword } from "@/lib/api/queries";
import {
  forgotPasswordSchema,
  resetCodeSchema,
  resetPasswordSchema,
  type ForgotPasswordValues,
  type ResetCodeValues,
  type ResetPasswordValues,
} from "@/lib/forms";
import { CodeInput } from "./code-input";
import { FormAlert, TextField } from "./form-bits";
import { PasswordStrength } from "./password-strength";

type Stage = { kind: "code" } | { kind: "password"; code: string } | { kind: "done" };

/** /forgot-password: ask for a reset code (the server never says whether the account exists), then go to /reset-password. */
export function ForgotPassword({ onSent }: { onSent: (identifier: string) => void }) {
  return <RequestCodeStep onSent={onSent} />;
}

/**
 * /reset-password?account=…: enter the code, then choose the new password. The API checks the code and the
 * new password together, in the last step.
 */
export function ResetPassword({ identifier, onOtherAccount, onBack }: { identifier: string; onOtherAccount: () => void; onBack: () => void }) {
  const [stage, setStage] = useState<Stage>({ kind: "code" });

  if (stage.kind === "done")
    return (
      <div>
        <p role="status">Your password was changed. Sign in with the new password.</p>
        <Button className="w-full" onClick={onBack}>
          Sign in
        </Button>
      </div>
    );
  if (stage.kind === "password")
    return (
      <NewPasswordStep
        identifier={identifier}
        code={stage.code}
        onDone={() => setStage({ kind: "done" })}
        onCodeAgain={() => setStage({ kind: "code" })}
      />
    );
  return <CodeStep identifier={identifier} onCode={(code) => setStage({ kind: "password", code })} onOtherAccount={onOtherAccount} />;
}

function RequestCodeStep({ onSent }: { onSent: (identifier: string) => void }) {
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
        <TextField id="reset-identifier" label="Email or username" autoComplete="username" autoFocus error={errors.identifier} {...form.register("identifier")} />
        <FormAlert error={forgot.error} />
        <Button type="submit" className="w-full">
          {isSubmitting && <Spinner />}
          Send a reset code
        </Button>
      </fieldset>
    </form>
  );
}

/** Reset step 1: the 6-digit code. Moves on as soon as all six digits are in. */
function CodeStep({ identifier, onCode, onOtherAccount }: { identifier: string; onCode: (code: string) => void; onOtherAccount: () => void }) {
  const resend = useForgotPassword();
  const form = useForm<ResetCodeValues>({ resolver: zodResolver(resetCodeSchema), defaultValues: { code: "" } });
  const { errors } = form.formState;
  const onSubmit = form.handleSubmit((v) => onCode(v.code));
  return (
    <form onSubmit={onSubmit} noValidate>
      <p className="mt-0 text-sm" role="status">
        If an account matches <b>{identifier}</b>, a 6-digit reset code was sent to it.
      </p>
      <Field className="form-field" data-invalid={!!errors.code}>
        <FieldLabel htmlFor="reset-code" className="font-normal">
          Reset code
        </FieldLabel>
        <Controller
          control={form.control}
          name="code"
          render={({ field }) => (
            <CodeInput id="reset-code" autoFocus invalid={!!errors.code} value={field.value} onChange={field.onChange} onBlur={field.onBlur} onComplete={() => onSubmit()} />
          )}
        />
        <FieldError className="form-error" errors={[errors.code]} />
      </Field>
      <FormAlert error={resend.error} />
      {resend.isSuccess && (
        <p className="text-sm" role="status">
          A new code was sent.
        </p>
      )}
      <Button type="submit" className="w-full">
        Continue
      </Button>
      <div className="mt-1 grid grid-cols-2 gap-2">
        <Button type="button" variant="link" disabled={resend.isPending} onClick={() => resend.mutate(identifier)}>
          {resend.isPending && <Spinner />}
          Send a new code
        </Button>
        <Button type="button" variant="link" onClick={onOtherAccount}>
          Use a different account
        </Button>
      </div>
    </form>
  );
}

/** Reset step 2: the new password with its strength, twice. A wrong or expired code comes back here from the API. */
function NewPasswordStep({ identifier, code, onDone, onCodeAgain }: { identifier: string; code: string; onDone: () => void; onCodeAgain: () => void }) {
  const reset = useResetPassword();
  const form = useForm<ResetPasswordValues>({ resolver: zodResolver(resetPasswordSchema), defaultValues: { newPassword: "", confirmPassword: "" } });
  const { errors, isSubmitting } = form.formState;
  const password = useWatch({ control: form.control, name: "newPassword" });
  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await reset.mutateAsync({ identifier, code, newPassword: v.newPassword });
      onDone();
    } catch {
      // Shown below from reset.error.
    }
  });
  return (
    <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting} className="contents">
        <TextField
          id="reset-new"
          label="New password"
          type="password"
          autoComplete="new-password"
          autoFocus
          error={errors.newPassword}
          {...form.register("newPassword")}
        />
        {/* Not the field's help text: that is a paragraph, and this holds a list. */}
        <PasswordStrength value={password} className="-mt-2 mb-3" />
        <TextField
          id="reset-confirm"
          label="Repeat the new password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword}
          {...form.register("confirmPassword")}
        />
        <FormAlert error={reset.error} />
        <Button type="submit" className="w-full">
          {isSubmitting && <Spinner />}
          Set new password
        </Button>
        <Button type="button" variant="link" className="w-full" onClick={onCodeAgain}>
          {reset.error ? "Enter the code again" : "Back to the code"}
        </Button>
      </fieldset>
    </form>
  );
}
