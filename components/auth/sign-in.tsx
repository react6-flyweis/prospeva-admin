"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { useLanding } from "@/lib/api/queries";
import { DEMO_ENABLED } from "@/lib/features";
import { EnrollStep } from "./enroll-step";
import { MfaStep } from "./mfa-step";
import { PasswordStep } from "./password-step";
import { SampleWorkspace } from "./sample-workspace";
import { WelcomeStep } from "./welcome-step";

/** Only same-site relative paths are allowed as a post-login redirect. */
function safePath(next: string | null | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login") ? next : "/";
}

/** The tokens stay in memory: they are short-lived and don't belong in the URL. */
type Step = { kind: "welcome" } | { kind: "password" } | { kind: "mfa"; token: string } | { kind: "enroll"; token: string };

/** Title and description per step; the welcome and password copy comes from `GET /public/landing` when it has loaded. */
function useHeading(kind: Step["kind"]) {
  const landing = useLanding().data;
  switch (kind) {
    case "welcome":
      return { title: landing?.welcome.title ?? "Welcome to Admin Control" };
    case "password":
      return { title: landing?.signin.title ?? "Sign in", description: landing?.signin.body ?? "Use your Prospeva username or email." };
    case "mfa":
      return { title: "Sign in", description: "Enter the 6-digit code from your authenticator app." };
    case "enroll":
      return { title: "Sign in", description: "Set up an authenticator app to finish signing in." };
  }
}

/**
 * /login: a welcome screen (sign in, or the new-staff routes), then password, then the authenticator code (or authenticator setup);
 * the floating sample workspace (sample-workspace.tsx) when DEMO_ENABLED.
 * Password reset, access requests and self-registration have their own routes (see auth-pages.tsx).
 */
export function SignIn() {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ kind: "welcome" });
  /** Set by the welcome screen's applications link; otherwise `?next=` from the auth guard. */
  const [next, setNext] = useState<string>();
  const done = () => router.replace(safePath(next ?? new URLSearchParams(window.location.search).get("next")));
  const toPassword = () => setStep({ kind: "password" });
  const toWelcome = () => {
    setNext(undefined);
    setStep({ kind: "welcome" });
  };
  const { title, description } = useHeading(step.kind);
  const signingIn = step.kind === "welcome" || step.kind === "password";

  return (
    <AuthCard title={title} description={description} back={step.kind === "welcome" ? undefined : { label: "Back", onClick: step.kind === "password" ? toWelcome : toPassword }}>
      {step.kind === "welcome" && (
        <WelcomeStep
          onSignIn={(path) => {
            setNext(path);
            toPassword();
          }}
        />
      )}
      {step.kind === "password" && (
        <PasswordStep
          onResult={(r) => setStep(r.challengeToken ? { kind: "mfa", token: r.challengeToken } : { kind: "enroll", token: r.enrollmentToken! })}
          onForgot={() => router.push("/forgot-password")}
        />
      )}
      {step.kind === "mfa" && <MfaStep challengeToken={step.token} onDone={done} onBack={toPassword} />}
      {step.kind === "enroll" && <EnrollStep enrollmentToken={step.token} onDone={done} onSignInAgain={toPassword} />}
      {DEMO_ENABLED && signingIn && <SampleWorkspace onDone={done} />}
    </AuthCard>
  );
}
