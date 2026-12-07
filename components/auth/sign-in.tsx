"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useStartDemo } from "@/lib/api/queries";
import { DEMO_ENABLED } from "@/lib/features";
import { EnrollStep } from "./enroll-step";
import { MfaStep } from "./mfa-step";
import { PasswordStep } from "./password-step";
import { ResetPassword } from "./reset-password";

/** Only same-site relative paths are allowed as a post-login redirect. */
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login") ? next : "/";
}

type Step = { kind: "password" } | { kind: "mfa"; token: string } | { kind: "enroll"; token: string } | { kind: "reset" };

const DESCRIPTIONS: Record<Step["kind"], string> = {
  password: "Sign in with your Prospeva staff account.",
  mfa: "Enter the 6-digit code from your authenticator app.",
  enroll: "Set up an authenticator app to finish signing in.",
  reset: "Reset your password with a code sent to your account.",
};

/** Opens the sample workspace (`POST /demo/start`). Only shown when `DEMO_ENABLED`. */
function SampleWorkspace({ onDone }: { onDone: () => void }) {
  const demo = useStartDemo();
  return (
    <div className="mt-4 border-t pt-4 text-center">
      <Button variant="outline" className="w-full" disabled={demo.isPending} onClick={() => demo.mutate(undefined, { onSuccess: onDone })}>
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
  );
}

/** Sign-in: password, then the authenticator code (or authenticator setup); password reset; the sample workspace when enabled. */
export function SignIn() {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ kind: "password" });
  const done = () => router.replace(nextPath());
  const toPassword = () => setStep({ kind: "password" });

  return (
    <AuthCard title={step.kind === "reset" ? "Reset password" : "Welcome to Admin Control"} description={DESCRIPTIONS[step.kind]}>
      {step.kind === "mfa" && <MfaStep challengeToken={step.token} onDone={done} onBack={toPassword} />}
      {step.kind === "enroll" && <EnrollStep enrollmentToken={step.token} onDone={done} onSignInAgain={toPassword} />}
      {step.kind === "reset" && <ResetPassword onBack={toPassword} />}
      {step.kind === "password" && (
        <>
          <PasswordStep
            onResult={(r) => setStep(r.challengeToken ? { kind: "mfa", token: r.challengeToken } : { kind: "enroll", token: r.enrollmentToken! })}
            onForgot={() => setStep({ kind: "reset" })}
          />
          {DEMO_ENABLED && <SampleWorkspace onDone={done} />}
        </>
      )}
    </AuthCard>
  );
}
