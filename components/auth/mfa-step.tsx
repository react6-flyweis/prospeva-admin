"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useVerifyMfa } from "@/lib/api/queries";
import { mfaSchema, type MfaValues } from "@/lib/forms";

/** Step 2: the 6-digit code from the authenticator app. */
export function MfaStep({ challengeToken, onDone, onBack }: { challengeToken: string; onDone: () => void; onBack: () => void }) {
  const verify = useVerifyMfa();
  const form = useForm<MfaValues>({ resolver: zodResolver(mfaSchema), defaultValues: { code: "" } });
  const { errors, isSubmitting } = form.formState;
  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await verify.mutateAsync({ challengeToken, code: v.code });
      onDone();
    } catch {
      // Shown below from verify.error.
    }
  });
  return (
    <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting} className="contents">
        <Field className="form-field" data-invalid={!!errors.code}>
          <FieldLabel htmlFor="login-code" className="font-normal">
            Authenticator code
          </FieldLabel>
          <Input id="login-code" inputMode="numeric" autoComplete="one-time-code" autoFocus aria-invalid={!!errors.code} {...form.register("code")} />
          <FieldError className="form-error" errors={[errors.code]} />
        </Field>
        {verify.error && (
          <p className="form-error" role="alert">
            {verify.error.message}
          </p>
        )}
        <Button type="submit" className="w-full">
          {isSubmitting && <Spinner />}
          {isSubmitting ? "Verifying…" : "Sign in"}
        </Button>
        <Button type="button" variant="link" className="w-full" onClick={onBack}>
          Use a different account
        </Button>
      </fieldset>
    </form>
  );
}
