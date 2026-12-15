"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanding } from "@/lib/api/queries";
import { SIGNUP_ENABLED } from "@/lib/features";

/** Shown until (or unless) `GET /public/landing` sends `welcome`. */
const FALLBACK = {
  body: "Already authorized? Sign in. New staff can accept an invitation or submit an access request for independent review.",
  applications: { label: "Review employer & business signups →", path: "/applications" },
};

/** The other signed-out routes, each its own page: new-staff ways in, then password reset. */
const NEW_STAFF = [
  { href: "/signup", label: "Create account with staff invitation" },
  ...(SIGNUP_ENABLED ? [{ href: "/register", label: "Create account without an invitation" }] : []),
  { href: "/request-access", label: "Request admin access" },
  { href: "/request-access/resume", label: "Resume / view saved access request" },
  { href: "/forgot-password", label: "Forgot password" },
];

/**
 * /login's first screen: the way to sign in, plus the new-staff routes.
 * `onSignIn` opens the sign-in form; with a path (the applications link) the user lands there after signing in.
 */
export function WelcomeStep({ onSignIn }: { onSignIn: (next?: string) => void }) {
  const welcome = useLanding().data?.welcome;
  const link = welcome?.linkToApplications;
  const apps = { label: link?.label ?? FALLBACK.applications.label, path: link?.path ?? FALLBACK.applications.path };
  return (
    <div className="grid gap-3">
      <Button variant="link" className="h-auto justify-start p-0 text-[15px] text-[#3d4c63]" onClick={() => onSignIn(apps.path)}>
        {apps.label}
      </Button>
      <p className="login-desc">{welcome?.body ?? FALLBACK.body}</p>
      <Button className="h-[50px] w-full text-[15px] font-semibold" onClick={() => onSignIn()}>
        Sign in <ArrowRight aria-hidden="true" />
      </Button>
      {NEW_STAFF.map((l) => (
        <Button key={l.href} variant="outline" className="h-12 w-full" asChild>
          <Link href={l.href}>{l.label}</Link>
        </Button>
      ))}
    </div>
  );
}
