"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { SigninChallenge } from "@/lib/api/schemas";
import { useSignin } from "@/lib/api/queries";
import { loginSchema, type LoginValues } from "@/lib/forms";

/** Step 1: email or username and password. Leads to the authenticator code, or to enrollment for an account without one. */
export function PasswordStep({ onResult, onForgot }: { onResult: (r: SigninChallenge) => void; onForgot: () => void }) {
  const signin = useSignin();
  const form = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { identifier: "", password: "" } });
  const { errors, isSubmitting } = form.formState;
  const onSubmit = form.handleSubmit(async (v) => {
    try {
      onResult(await signin.mutateAsync(v));
    } catch {
      // Shown below from signin.error.
    }
  });
  return (
    <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting} className="contents">
        <Field className="form-field" data-invalid={!!errors.identifier}>
          <FieldLabel htmlFor="login-identifier" className="font-normal">
            Email or username
          </FieldLabel>
          <Input id="login-identifier" autoComplete="username" aria-invalid={!!errors.identifier} {...form.register("identifier")} />
          <FieldError className="form-error" errors={[errors.identifier]} />
        </Field>
        <Field className="form-field" data-invalid={!!errors.password}>
          <FieldLabel htmlFor="login-password" className="font-normal">
            Password
          </FieldLabel>
          <Input id="login-password" type="password" autoComplete="current-password" aria-invalid={!!errors.password} {...form.register("password")} />
          <FieldError className="form-error" errors={[errors.password]} />
        </Field>
        {signin.error && (
          <p className="form-error" role="alert">
            {signin.error.message}
          </p>
        )}
        <Button type="submit" className="w-full">
          {isSubmitting && <Spinner />}
          {isSubmitting ? "Checking…" : "Continue"}
        </Button>
        <Button type="button" variant="link" className="w-full" onClick={onForgot}>
          Forgot your password?
        </Button>
      </fieldset>
    </form>
  );
}
