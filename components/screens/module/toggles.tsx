"use client";

import { Network, ShieldAlert } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import type { Screen, ScreenToggle } from "@/lib/api/schemas";
import { useToggle } from "@/lib/api/queries";
import { useReadOnly } from "@/lib/navigation";

function ToggleBanner({ screen, t }: { screen: Screen; t: ScreenToggle }) {
  const readOnly = useReadOnly();
  const toggle = useToggle();
  const pending = toggle.isPending && toggle.variables.key === t.key;
  const isRisk = screen.slug === "risk-fraud";
  return (
    <Alert role="region" aria-label={t.label} className={`route-banner ${isRisk ? "risk" : ""}`}>
      <div>
        {isRisk ? <ShieldAlert aria-hidden="true" /> : <Network aria-hidden="true" />}
        <span>
          <b>{t.label}</b>
          <small>{t.sublabel}</small>
        </span>
      </div>
      <Switch
        aria-label={t.label}
        disabled={readOnly || t.locked || pending}
        checked={pending ? toggle.variables.enabled : t.enabled}
        onCheckedChange={(enabled) => toggle.mutate({ module: screen.slug, key: t.key, enabled, label: t.label })}
      />
    </Alert>
  );
}

/** Screen-wide switches shown as banners (e.g. smart routing, risk engine). PATCH /<slug>/toggles/:key. */
export function ScreenToggles({ screen }: { screen: Screen }) {
  return screen.toggles.map((t) => <ToggleBanner key={t.key} screen={screen} t={t} />);
}
