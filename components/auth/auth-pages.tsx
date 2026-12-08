"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AuthCard } from "./auth-card";
import { RequestAccess } from "./request-access";
import { ForgotPassword, ResetPassword } from "./reset-password";
import { ResumeAccess } from "./resume-access";
import { SignUp } from "./sign-up";

/** Signed-out pages other than sign-in, one per route (app/forgot-password, app/request-access, …). Each goes back to /login. */
function useBackToLogin() {
  const router = useRouter();
  return () => router.push("/login");
}

/** /forgot-password: sends the code, then opens /reset-password for that account. */
export function ForgotPasswordPage() {
  const router = useRouter();
  return (
    <AuthCard title="Forgot your password?" description="We'll send a reset code to your account." back={{ label: "Back to sign in", href: "/login" }}>
      <ForgotPassword onSent={(identifier) => router.push(`/reset-password?account=${encodeURIComponent(identifier)}`)} />
    </AuthCard>
  );
}

/** /reset-password?account=…: the code, then the new password. Without an account it points back to /forgot-password. */
export function ResetPasswordPage() {
  const router = useRouter();
  const back = useBackToLogin();
  const account = useSearchParams().get("account")?.trim() ?? "";
  const toForgot = () => router.push("/forgot-password");
  return (
    <AuthCard title="Reset password" description="Enter the code we sent, then choose a new password." back={{ label: "Back", href: "/forgot-password" }}>
      {account ? (
        <ResetPassword identifier={account} onOtherAccount={toForgot} onBack={back} />
      ) : (
        <div>
          <p role="status">Send a reset code to your account first.</p>
          <Button className="w-full" onClick={toForgot}>
            Send a reset code
          </Button>
        </div>
      )}
    </AuthCard>
  );
}

/** /request-access */
export function RequestAccessPage() {
  const back = useBackToLogin();
  return (
    <AuthCard title="Request admin access" description="Your request goes to independent review. Nothing is granted until it is approved." back={{ label: "Back to sign in", href: "/login" }}>
      <RequestAccess onBack={back} />
    </AuthCard>
  );
}

/** /request-access/resume */
export function ResumeAccessPage() {
  const back = useBackToLogin();
  return (
    <AuthCard title="Saved access request" description="Open a saved request with its reference and resume code." back={{ label: "Back to sign in", href: "/login" }}>
      <ResumeAccess onBack={back} />
    </AuthCard>
  );
}

/**
 * /signup: create an account from a staff invitation (always available).
 * /register: create one without an invitation (only when SIGNUP_ENABLED; the route answers 404 otherwise).
 */
export function SignUpPage({ invitation }: { invitation: boolean }) {
  const back = useBackToLogin();
  return (
    <AuthCard
      title="Create your staff account"
      description="Create your staff credentials. The account needs an approved access request before it can sign in."
      back={{ label: "Back to sign in", href: "/login" }}
    >
      <SignUp invitation={invitation} onBack={back} />
    </AuthCard>
  );
}
