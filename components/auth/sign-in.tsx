"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useSignin, useStartDemo, useVerifyMfa } from "@/lib/api/queries";
import { loginSchema, mfaSchema, type LoginValues, type MfaValues } from "@/lib/forms";

/** Only same-site relative paths are allowed as a post-login redirect. */
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login") ? next : "/";
}

function PasswordStep({ onChallenge }: { onChallenge: (token: string) => void }) {
  const signin = useSignin();
  const form = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { identifier: "", password: "" } });
  const { errors, isSubmitting } = form.formState;
  const onSubmit = form.handleSubmit(async (v) => {
    try {
      onChallenge((await signin.mutateAsync(v)).challengeToken);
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
      </fieldset>
    </form>
  );
}

function MfaStep({ challengeToken, onDone, onBack }: { challengeToken: string; onDone: () => void; onBack: () => void }) {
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

/** Two-step sign-in (password, then authenticator code), plus the sample workspace where the backend allows it. */
export function SignIn() {
  const router = useRouter();
  const demo = useStartDemo();
  const [challenge, setChallenge] = useState<string | null>(null);
  const done = () => router.replace(nextPath());

  return (
    <AuthCard
      title="Admin Control"
      description={challenge ? "Enter the 6-digit code from your authenticator app." : "Sign in with your Prospeva staff account."}
    >
      {challenge ? (
        <MfaStep challengeToken={challenge} onDone={done} onBack={() => setChallenge(null)} />
      ) : (
        <>
          <PasswordStep onChallenge={setChallenge} />
          <div className="mt-4 border-t pt-4 text-center">
            <Button variant="outline" className="w-full" disabled={demo.isPending} onClick={() => demo.mutate(undefined, { onSuccess: done })}>
              {demo.isPending && <Spinner />}
              {demo.isPending ? "Opening…" : "Open the sample workspace"}
            </Button>
            <p className="mt-2 mb-0 text-xs text-muted-foreground">Sample data only. Not available on every environment.</p>
            {demo.error && (
              <p className="form-error" role="alert">
                {demo.error.message}
              </p>
            )}
          </div>
        </>
      )}
    </AuthCard>
  );
}
