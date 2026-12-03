"use client";

import { ActionList, noteField } from "@/components/common/action-list";
import { Panel, Pill, Status } from "@/components/common/display";
import { SimpleTable } from "@/components/common/simple-table";
import { DetailsSkeleton, RecordsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { endpoints } from "@/lib/api/endpoints";
import type { Integrations, PartnerRequest } from "@/lib/api/schemas";
import { useApiRead } from "@/lib/api/queries";
import type { DialogField } from "@/lib/forms";
import { DetailRow, when } from "../../details/detail-row";

const SLUG = "settings";
const isDraft = (r: PartnerRequest) => /draft|returned/i.test(r.status);
const inReview = (r: PartnerRequest) => /review/i.test(r.status);
/** Checklist answers travel as `check0…n` in the dialog, then as { label: true } in the body. */
const checkKey = (i: number) => `check${i}`;

/** Partner connections, and requests to change their configuration (review records only). */
export function PartnerRequestsPanel() {
  const res = useApiRead(SLUG, ["integrations"], endpoints.integrations);
  const d = res.data;
  const form = d?.requestForm;
  const checklist = form?.checklist ?? [];

  const fields = (r?: PartnerRequest): DialogField[] => [
    { key: "partner", label: "Partner", type: "select", required: true, options: (d?.integrations ?? []).map((i) => i.name), defaultValue: r?.partner },
    { key: "scope", label: "Scope", required: true, defaultValue: r?.scope },
    { key: "environment", label: "Environment", type: "select", required: true, options: form?.environments ?? [], defaultValue: r?.environment },
    { key: "contractRef", label: "Contract reference", required: true, defaultValue: r?.contractRef },
    { key: "effectiveDate", label: "Effective date", type: "date", required: true, defaultValue: r?.effectiveDate?.slice(0, 10) },
    { key: "recordRef", label: "Settings record", type: "record", source: { slug: "settings" }, defaultValue: r?.recordRef },
    { key: "assignedTeam", label: "Reviewing team", type: "select", required: true, options: form?.teams ?? [], defaultValue: r?.assignedTeam },
    { key: "proposedChange", label: "Proposed change", type: "textarea", required: true, defaultValue: r?.proposedChange },
    { key: "reason", label: "Reason", type: "textarea", required: true, defaultValue: r?.reason },
    ...checklist.map((label, i): DialogField => ({ key: checkKey(i), label, type: "checkbox", required: true, defaultValue: r?.checklist[label] ?? false })),
    {
      key: "attachment",
      label: r?.attachment ? `Replace attachment (${r.attachment.name})` : "Attachment",
      type: "file",
      help: form?.attachment?.note,
      file: { allowed: form?.attachment?.allowed, maxBytes: form?.attachment?.maxKb ? form.attachment.maxKb * 1024 : undefined },
    },
  ];

  /** Dialog values → request body: checklist answers regrouped under their labels. */
  const body = (b: Record<string, unknown>) => {
    const out: Record<string, unknown> = { checklist: Object.fromEntries(checklist.map((label, i) => [label, b[checkKey(i)] === true])) };
    for (const [k, v] of Object.entries(b)) if (!k.startsWith("check")) out[k] = v;
    return out;
  };
  const decide = (decision: "approve" | "reject") => (r: PartnerRequest, b: Record<string, unknown>) =>
    endpoints.decidePartnerRequest(r.reference, { decision, note: String(b.note) });

  return (
    <>
      <Panel title="Integrations">
        {res.error && !d && <ErrorState message={res.error.message} onRetry={() => res.refetch()} />}
        {!d && !res.error && <RecordsSkeleton rows={3} label="Loading integrations…" />}
        {d && <IntegrationTable data={d} />}
      </Panel>
      <ActionList
        slug={SLUG}
        listKey="partner-config-requests"
        title="Partner configuration requests"
        fetch={endpoints.partnerRequests}
        rowKey={(r) => r.reference}
        empty="No partner configuration requests."
        intro={form?.notice && <p className="muted m-0 px-[15px] pt-[12px]">{form.notice}</p>}
        columns={[
          { key: "reference", label: "Request" },
          { key: "partner", label: "Partner" },
          { key: "environment", label: "Environment" },
          { key: "proposedChange", label: "Change" },
          { key: "assignedTeam", label: "Team" },
          { key: "status", label: "Status", render: (r) => <Status value={r.status} /> },
        ]}
        actions={[
          { label: "View", view: (r) => <PartnerRequestView reference={r.reference} />, title: (r) => `${r.reference} · ${r.partner}` },
          { label: "Edit", show: isDraft, fields: (r) => fields(r), title: (r) => `Edit ${r.reference}`, run: (r, b) => endpoints.updatePartnerRequest(r.reference, body(b)) },
          { label: "Check", show: isDraft, run: (r) => endpoints.checkPartnerRequest(r.reference) },
          { label: "Submit", show: isDraft, fields: [], title: (r) => `Submit ${r.reference} for independent review?`, run: (r) => endpoints.submitPartnerRequest(r.reference) },
          { label: "Approve", show: inReview, fields: [noteField()], title: (r) => `Approve ${r.reference}`, run: decide("approve") },
          { label: "Reject", destructive: true, show: inReview, fields: [noteField()], title: (r) => `Reject ${r.reference}`, run: decide("reject") },
          { label: "Delete", destructive: true, show: isDraft, fields: [], title: (r) => `Delete draft ${r.reference}?`, run: (r) => endpoints.deletePartnerRequest(r.reference) },
        ]}
        create={{
          label: "New request",
          title: "New partner configuration request",
          description: d?.note ?? "Saved as a draft. Credentials are never entered here.",
          submitLabel: "Save draft",
          fields: fields(),
          run: (b) => endpoints.createPartnerRequest(body(b)),
        }}
      />
    </>
  );
}

function IntegrationTable({ data }: { data: Integrations }) {
  return (
    <SimpleTable
      label="Integrations"
      rows={data.integrations}
      rowKey={(i) => i.name}
      columns={[
        { key: "name", label: "Partner" },
        { key: "capability", label: "Capability" },
        {
          key: "credentials",
          label: "Credentials",
          render: (i) =>
            i.credentialExpiresInDays != null ? (
              <Pill tone={i.credentialExpiresInDays <= 30 ? "amber" : "green"}>Expire in {i.credentialExpiresInDays} days</Pill>
            ) : i.connectedOn ? (
              `Connected ${when(i.connectedOn)}`
            ) : (
              "—"
            ),
        },
        { key: "status", label: "Status", render: (i) => <Status value={i.status} /> },
      ]}
    />
  );
}

/** GET /settings/partner-config-requests/:ref: the request and its history. */
function PartnerRequestView({ reference }: { reference: string }) {
  const res = useApiRead(SLUG, ["partner-config-request", reference], () => endpoints.partnerRequest(reference));
  if (res.error && !res.data) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!res.data) return <DetailsSkeleton rows={6} label="Loading request…" />;
  const r = res.data.request;
  return (
    <div className="grid gap-3.5">
      <dl className="m-0">
        <DetailRow label="Status" value={<Status value={r.status} />} />
        <DetailRow label="Scope" value={r.scope} />
        <DetailRow label="Environment" value={r.environment} />
        <DetailRow label="Contract" value={r.contractRef} />
        <DetailRow label="Effective" value={r.effectiveDate} />
        <DetailRow label="Settings record" value={r.recordRef} />
        <DetailRow label="Reviewing team" value={r.assignedTeam} />
        <DetailRow label="Proposed change" value={r.proposedChange} />
        <DetailRow label="Reason" value={r.reason} />
        <DetailRow label="Attachment" value={r.attachment?.name} />
        <DetailRow label="Created by" value={r.createdBy} />
      </dl>
      <ul className="m-0 grid list-none gap-1.5 p-0 text-[13px]">
        {r.history.map((h, i) => (
          <li key={i}>
            <b>{h.action}</b> · {h.by} · {when(h.at)}
            {h.note && ` · ${h.note}`}
          </li>
        ))}
      </ul>
    </div>
  );
}
