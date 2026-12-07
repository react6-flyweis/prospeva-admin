import { ShieldCheck } from "lucide-react";

const STEPS = ["Sign in with your staff credentials", "Verify your identity", "Complete multifactor verification", "Act within your approved role"];

/** Split layout used by the signed-out screens (sign in, password reset): brand panel left, form right. */
export function AuthCard({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <main className="login-split">
      <section className="login-hero" aria-label="Prospeva Admin Control">
        <div>
          <div className="login-hero-brand">Prospeva</div>
          <div className="login-hero-sub">Admin Control</div>
        </div>
        <div>
          <p className="login-eyebrow">Authorized staff access</p>
          <h2>
            One identity.
            <br />
            Accountable access.
          </h2>
          <p className="login-hero-lead">Keep platform operations, risk and compliance in the right hands.</p>
          <ul>
            {STEPS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
        <p className="login-hero-foot">
          <ShieldCheck aria-hidden="true" />
          Account creation never grants an administrative role by itself.
        </p>
      </section>
      <section className="login-panel">
        <div className="login-panel-inner">
          <p className="login-eyebrow">Prospeva Admin Portal</p>
          <h1>{title}</h1>
          <p className="login-desc">{description}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
