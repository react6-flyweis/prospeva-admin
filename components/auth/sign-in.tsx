"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { DEMO_ENABLED, SIGNUP_ENABLED } from "@/lib/features";
import { EnrollStep } from "./enroll-step";
import { MfaStep } from "./mfa-step";
import { PasswordStep } from "./password-step";
import { SampleWorkspace } from "./sample-workspace";

/** Only same-site relative paths are allowed as a post-login redirect. */
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login") ? next : "/";
}

/** The tokens stay in memory: they are short-lived and don't belong in the URL. */
type Step = { kind: "password" } | { kind: "mfa"; token: string } | { kind: "enroll"; token: string };

const DESCRIPTIONS: Record<Step["kind"], string> = {
  password: "Sign in with your Prospeva staff account.",
  mfa: "Enter the 6-digit code from your authenticator app.",
  enroll: "Set up an authenticator app to finish signing in.",
};

/** Ways in for someone without a staff account, each its own page: an access request, a saved one, or (when enabled) an invitation. */
function NewStaffLinks() {
  const links = [
    { href: "/signup", label: "Create account with staff invitation" },
    ...(SIGNUP_ENABLED ? [{ href: "/register", label: "Create account without an invitation" }] : []),
    { href: "/request-access", label: "Request admin access" },
    { href: "/request-access/resume", label: "Resume or view a saved access request" },
  ];
  return (
    <nav className="mt-4 grid gap-1 border-t pt-4" aria-label="New staff">
      <p className="m-0 text-center text-xs text-muted-foreground">New to Admin Control?</p>
      {links.map((l) => (
        <Button key={l.href} variant="link" className="w-full" asChild>
          <Link href={l.href}>{l.label}</Link>
        </Button>
      ))}
    </nav>
  );
}

/**
 * /login: password, then the authenticator code (or authenticator setup); the floating sample workspace (sample-workspace.tsx) when DEMO_ENABLED.
 * Password reset, access requests and self-registration have their own routes (see auth-pages.tsx).
 */
export function SignIn() {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ kind: "password" });
  const done = () => router.replace(nextPath());
  const toPassword = () => setStep({ kind: "password" });

  return (
    <AuthCard title="Welcome to Admin Control" description={DESCRIPTIONS[step.kind]} back={step.kind === "password" ? undefined : { label: "Back", onClick: toPassword }}>
      {step.kind === "mfa" && <MfaStep challengeToken={step.token} onDone={done} onBack={toPassword} />}
      {step.kind === "enroll" && <EnrollStep enrollmentToken={step.token} onDone={done} onSignInAgain={toPassword} />}
      {step.kind === "password" && (
        <>
          <PasswordStep
            onResult={(r) => setStep(r.challengeToken ? { kind: "mfa", token: r.challengeToken } : { kind: "enroll", token: r.enrollmentToken! })}
            onForgot={() => router.push("/forgot-password")}
          />
          <NewStaffLinks />
        </>
      )}
      {DEMO_ENABLED && step.kind === "password" && <SampleWorkspace onDone={done} />}
    </AuthCard>
  );
}
