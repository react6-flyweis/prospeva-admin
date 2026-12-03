"use client";

import { ModuleSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { useRestrictionScreen } from "@/lib/api/queries";
import { useReadOnly } from "@/lib/navigation";
import { RestrictionHistory } from "./history";
import { RestrictionRegister } from "./register";
import { RestrictionRequestForm } from "./request-form";

/**
 * Account Restrictions: scoped restrictions and restorations, each through independent review.
 * GET /account-restrictions gives the notice, counts and form choices.
 */
export function RestrictionsScreen() {
  const screen = useRestrictionScreen();
  const readOnly = useReadOnly();
  if (screen.error) return <ErrorState message={screen.error.message} onRetry={() => screen.refetch()} />;
  if (!screen.data) return <ModuleSkeleton label="Loading Account Restrictions…" />;
  const s = screen.data;
  const c = s.counts;

  return (
    <div className="restriction-page">
      {s.banner && (
        <section className="restriction-notice">
          <b>{s.banner.title}</b>
          <p>{s.banner.body}</p>
        </section>
      )}
      <div className="restriction-toolbar p-0">
        <span>{c.summary || `${c.pending ?? 0} pending · ${c.restricted ?? 0} restricted`}</span>
      </div>
      <RestrictionRequestForm screen={s} readOnly={readOnly} />
      <RestrictionRegister statuses={s.statuses} readOnly={readOnly} />
      <RestrictionHistory />
    </div>
  );
}
