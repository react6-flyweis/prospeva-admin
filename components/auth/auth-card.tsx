"use client";

import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHealth, useLanding } from "@/lib/api/queries";

/** Shown until (or unless) `GET /public/landing` answers. */
const FALLBACK = {
  product: "Prospeva Admin Control",
  kicker: "Authorized staff access",
  headline: "One identity. Accountable access.",
  subheadline: "Keep platform operations, risk and compliance in the right hands.",
  steps: ["Sign in with your staff credentials", "Verify your identity", "Complete multifactor verification", "Act within your approved role"],
  note: "Account creation never grants an administrative role by itself.",
};

/** API status under the form: the QA backend can take a minute to wake up, so say so rather than fail silently. */
function ApiStatus() {
  const health = useHealth();
  if (health.isSuccess) return null;
  return (
    <p className="mt-4 mb-0 text-center text-xs text-muted-foreground" role="status">
      {health.isError ? "The Prospeva API isn't answering. Sign-in may fail until it is back." : "Connecting to the Prospeva API… this can take up to a minute."}
    </p>
  );
}

/** Where the page's back link goes: another route, or an earlier step on the same page. */
export type AuthBack = { label: string; href: string } | { label: string; onClick: () => void };

function BackLink({ back }: { back: AuthBack }) {
  const content = (
    <>
      <ArrowLeft aria-hidden="true" /> {back.label}
    </>
  );
  return (
    <Button variant="ghost" size="sm" className="-ml-2 mb-4 text-[#3d4c63]" asChild={"href" in back} onClick={"onClick" in back ? back.onClick : undefined}>
      {"href" in back ? <Link href={back.href}>{content}</Link> : content}
    </Button>
  );
}

/** Split layout used by the signed-out screens (sign in, password reset, access requests): brand panel left, form right. */
export function AuthCard({ title, description, back, children }: { title: string; description?: string; back?: AuthBack; children: React.ReactNode }) {
  const landing = useLanding().data;
  const l = {
    kicker: landing?.kicker ?? FALLBACK.kicker,
    headline: landing?.headline ?? FALLBACK.headline,
    subheadline: landing?.subheadline ?? FALLBACK.subheadline,
    steps: landing?.steps.length ? landing.steps : FALLBACK.steps,
    note: landing?.note ?? FALLBACK.note,
  };
  // "One identity. Accountable access." → one sentence per line.
  const headline = l.headline.split(/(?<=\.)\s+/);
  const [brand, ...sub] = (landing?.product ?? FALLBACK.product).split(" ");

  return (
    <main className="login-split">
      <section className="login-hero" aria-label={landing?.product ?? FALLBACK.product}>
        <div>
          <div className="login-hero-brand">{brand}</div>
          <div className="login-hero-sub">{sub.join(" ")}</div>
        </div>
        <div>
          <p className="login-eyebrow">{l.kicker}</p>
          <h2>
            {headline.map((line, i) => (
              <span key={line}>
                {i > 0 && <br />}
                {line}
              </span>
            ))}
          </h2>
          <p className="login-hero-lead">{l.subheadline}</p>
          <ul>
            {l.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
        <p className="login-hero-foot">
          <ShieldCheck aria-hidden="true" />
          {l.note}
        </p>
      </section>
      <section className="login-panel">
        <div className="login-panel-inner">
          {back && <BackLink back={back} />}
          <p className="login-eyebrow">Prospeva Admin Portal</p>
          <h1>{title}</h1>
          {description && <p className="login-desc">{description}</p>}
          {children}
          <ApiStatus />
        </div>
      </section>
    </main>
  );
}
