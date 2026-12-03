"use client";

import { ActionList } from "@/components/common/action-list";
import { Pill, Status } from "@/components/common/display";
import { DetailsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { endpoints } from "@/lib/api/endpoints";
import type { FcChange } from "@/lib/api/schemas";
import { useApiRead } from "@/lib/api/queries";
import { humanize } from "@/lib/modules";
import { DetailRow } from "../details/detail-row";

const SLUG = "feature-controls";
const isDraft = (c: FcChange) => /draft/i.test(c.status);
const describe = (c: FcChange) =>
  [c.change.enabled === undefined ? "" : c.change.enabled ? "Activate" : "Deactivate", c.change.availability].filter(Boolean).join(" · ") || "—";

/** Under the service cards: on/off changes staged from the card switches, waiting to be submitted or approved. */
export function FeatureControlsExtras() {
  return (
    <ActionList
      slug={SLUG}
      listKey="changes"
      title="Staged changes"
      fetch={endpoints.fcChanges}
      rowKey={(c) => c.reference}
      empty="No staged changes. Flip a service's switch to stage one."
      columns={[
        { key: "reference", label: "Change" },
        { key: "title", label: "Service", render: (c) => c.title || c.service },
        { key: "change", label: "Change", render: describe },
        { key: "createdBy", label: "Staged by" },
        { key: "status", label: "Status", render: (c) => <Status value={c.status} /> },
      ]}
      actions={[
        { label: "Impact", view: (c) => <ImpactView reference={c.reference} />, title: (c) => `Impact of ${c.reference}` },
        {
          label: "Submit",
          show: isDraft,
          fields: [],
          title: (c) => `Submit ${c.reference} for approval?`,
          description: () => "A second approver must confirm before the service changes.",
          run: (c) => endpoints.fcSubmitChange(c.reference),
        },
        { label: "Discard", destructive: true, show: isDraft, fields: [], title: (c) => `Discard ${c.reference}?`, run: (c) => endpoints.fcDiscardChange(c.reference) },
      ]}
    />
  );
}

/** GET /feature-controls/changes/:ref/impact: which screens depend on the service and how many open records they hold. */
function ImpactView({ reference }: { reference: string }) {
  const res = useApiRead(SLUG, ["change-impact", reference], () => endpoints.fcChangeImpact(reference));
  if (res.error && !res.data) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!res.data) return <DetailsSkeleton rows={4} label="Checking impact…" />;
  const { change, impact } = res.data;
  return (
    <div className="grid gap-3.5 text-[13px]">
      <dl className="m-0">
        <DetailRow label="Service" value={change.title || change.service} />
        <DetailRow label="Change" value={describe(change)} />
        <DetailRow label="Reason" value={change.change.reason} />
        <DetailRow label="Direction" value={humanize(impact.direction)} />
        <DetailRow label="Risk" value={impact.risk && <Pill tone={/high/i.test(impact.risk) ? "red" : /medium/i.test(impact.risk) ? "amber" : "green"}>{impact.risk}</Pill>} />
        <DetailRow
          label="Open records"
          value={Object.entries(impact.openRecordsInDependentModules)
            .map(([m, n]) => `${humanize(m)}: ${n}`)
            .join(" · ")}
        />
      </dl>
      {impact.notes.map((n) => (
        <p key={n} className="m-0">
          {n}
        </p>
      ))}
    </div>
  );
}
