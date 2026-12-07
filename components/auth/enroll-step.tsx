"use client";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CodeInput } from "@/components/auth/code-input";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useMfaEnrollConfirm, useMfaEnrollStart } from "@/lib/api/queries";
import { mfaSchema, type MfaValues } from "@/lib/forms";

/** Group a base32 secret in fours so it is easier to type into an app. */
const grouped = (secret: string) => secret.replace(/(.{4})/g, "$1 ").trim();

/**
 * First sign-in without an authenticator: get a secret, add it to an authenticator app, then confirm
 * with the first code. If the server signs the user in on confirm, `onDone`; otherwise back to sign in.
 */
export function EnrollStep({ enrollmentToken, onDone, onSignInAgain }: { enrollmentToken: string; onDone: () => void; onSignInAgain: () => void }) {
  const start = useMfaEnrollStart();
  const confirm = useMfaEnrollConfirm();
  const form = useForm<MfaValues>({ resolver: zodResolver(mfaSchema), defaultValues: { code: "" } });
  const { errors, isSubmitting } = form.formState;
  const enrollment = start.data;

  const onSubmit = form.handleSubmit(async (v) => {
    try {
      const session = await confirm.mutateAsync({ enrollmentToken, code: v.code });
      if (session) onDone();
    } catch {
      // Shown below from confirm.error.
    }
  });

  if (confirm.isSuccess && !confirm.data)
    return (
      <div>
        <p role="status">Your authenticator is set up. Sign in again with your password and a code from the app.</p>
        <Button className="w-full" onClick={onSignInAgain}>
          Sign in
        </Button>
      </div>
    );

  if (!enrollment)
    return (
      <div>
        <p>Your account needs an authenticator app (such as Google Authenticator or Microsoft Authenticator) before you can sign in.</p>
        {start.error && (
          <p className="form-error" role="alert">
            {start.error.message}
          </p>
        )}
        <Button className="w-full" disabled={start.isPending} onClick={() => start.mutate(enrollmentToken)}>
          {start.isPending && <Spinner />}
          Set up an authenticator
        </Button>
        <Button type="button" variant="link" className="w-full" onClick={onSignInAgain}>
          Use a different account
        </Button>
      </div>
    );

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting} className="contents">
        <Field className="form-field">
          <FieldLabel htmlFor="enroll-secret" className="font-normal">
            Setup key
          </FieldLabel>
          <Input id="enroll-secret" readOnly value={grouped(enrollment.secret)} className="font-mono" onFocus={(e) => e.currentTarget.select()} />
          <FieldDescription>
            In your authenticator app, add an account and enter this key{enrollment.issuer ? ` for ${enrollment.issuer}` : ""}.
            {enrollment.otpauthUrl && (
              <>
                {" "}
                On a phone you can{" "}
                <a href={enrollment.otpauthUrl} className="underline">
                  open it in the app
                </a>
                .
              </>
            )}
          </FieldDescription>
        </Field>
        <Field className="form-field" data-invalid={!!errors.code}>
          <FieldLabel htmlFor="enroll-code" className="font-normal">
            First code from the app
          </FieldLabel>
          <Controller
            control={form.control}
            name="code"
            render={({ field }) => <CodeInput id="enroll-code" invalid={!!errors.code} value={field.value} onChange={field.onChange} onBlur={field.onBlur} />}
          />
          <FieldError className="form-error" errors={[errors.code]} />
        </Field>
        {confirm.error && (
          <p className="form-error" role="alert">
            {confirm.error.message}
          </p>
        )}
        <Button type="submit" className="w-full">
          {isSubmitting && <Spinner />}
          {isSubmitting ? "Confirming…" : "Confirm and sign in"}
        </Button>
      </fieldset>
    </form>
  );
}
