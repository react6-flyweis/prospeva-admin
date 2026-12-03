"use client";

import { ActionList } from "@/components/common/action-list";
import { DetailsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { endpoints } from "@/lib/api/endpoints";
import { useApiRead } from "@/lib/api/queries";
import { DetailRow, when } from "../details/detail-row";

const SLUG = "approvals";

/** Under the approval queue: saved drafts, the policies, and a manual maker-checker request. */
export function ApprovalExtras() {
  const policies = useApiRead(SLUG, ["policies"], endpoints.approvalPolicies);
  const policyOptions = (policies.data?.docs ?? []).map((p) => ({ value: p.key, label: p.title || p.key }));

  return (
    <div className="grid gap-3.5">
      <ActionList
        slug={SLUG}
        listKey="drafts"
        title="Saved drafts"
        fetch={() => endpoints.approvalDrafts()}
        rowKey={(d) => d.reference}
        columns={[
          { key: "reference", label: "Draft" },
          { key: "title", label: "Request", render: (d) => d.title || d.action || "—" },
          { key: "module", label: "Screen", render: (d) => d.module || "—" },
          { key: "createdAt", label: "Saved", render: (d) => when(d.createdAt) || "—" },
        ]}
        actions={[
          { label: "Submit for approval", run: (d) => endpoints.submitApprovalDraft(d.reference) },
          { label: "Discard", destructive: true, fields: [], title: (d) => `Discard ${d.reference}?`, run: (d) => endpoints.deleteApprovalDraft(d.reference) },
        ]}
        create={{
          label: "New approval request",
          title: "New maker-checker request",
          description: "Opens a request in the queue. Each required function must approve it, and you can't approve your own.",
          submitLabel: "Create request",
          fields: [
            { key: "policyKey", label: "Policy", type: "select", required: true, options: policyOptions },
            { key: "action", label: "What needs approval", required: true, placeholder: "e.g. Release held payroll" },
            { key: "value", label: "Value or subject", required: true, placeholder: "e.g. PAY-2086" },
            { key: "risk", label: "Risk", type: "select", required: true, options: ["Low", "Medium", "High"], defaultValue: "Medium" },
            { key: "purpose", label: "Purpose", type: "textarea", required: true },
          ],
          run: ({ purpose, ...rest }) => endpoints.createApproval({ ...rest, payload: { purpose } }),
        }}
      />
      <ActionList
        slug={SLUG}
        listKey="policies"
        title="Approval policies"
        fetch={() => endpoints.approvalPolicies()}
        rowKey={(p) => p.key}
        columns={[
          { key: "title", label: "Policy", render: (p) => p.title || p.key },
          { key: "functionsLabel", label: "Approvers", render: (p) => p.requiredFunctions.join(" + ") || p.functionsLabel || "—" },
          { key: "ttlMinutes", label: "Expires after", render: (p) => (p.ttlMinutes ? `${Math.round(p.ttlMinutes / 60)} h` : "—") },
        ]}
        actions={[{ label: "View", view: (p) => <PolicyView policyKey={p.key} />, title: (p) => p.title || p.key }]}
      />
    </div>
  );
}

/** GET /approvals/policies/:key: who signs, the rules every request follows, and requests still open. */
function PolicyView({ policyKey }: { policyKey: string }) {
  const res = useApiRead(SLUG, ["policy", policyKey], () => endpoints.approvalPolicy(policyKey));
  if (res.error && !res.data) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!res.data) return <DetailsSkeleton rows={4} label="Loading policy…" />;
  const { policy: p, rules, openRequests } = res.data;
  return (
    <div className="grid gap-3.5 text-[13px]">
      <dl className="m-0">
        <DetailRow label="Approvers" value={p.approvers} />
        <DetailRow label="Required functions" value={p.requiredFunctions.join(", ") || p.functionsLabel} />
        <DetailRow label="Expires after" value={p.ttlMinutes ? `${Math.round(p.ttlMinutes / 60)} hours` : undefined} />
      </dl>
      <ul className="m-0 grid list-disc gap-1 pl-5">
        {rules.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <p className="m-0">
        {openRequests.length ? `Open requests: ${openRequests.map((r) => `${r.reference} (${r.action || r.status})`).join(", ")}` : "No open requests under this policy."}
      </p>
    </div>
  );
}
