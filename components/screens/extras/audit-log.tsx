"use client";

import { ActionList } from "@/components/common/action-list";
import { Panel, Pill, Status } from "@/components/common/display";
import { RecordsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { endpoints } from "@/lib/api/endpoints";
import { useApiRead } from "@/lib/api/queries";
import { downloadText } from "@/lib/csv";
import { when } from "../details/detail-row";

const SLUG = "audit-log";

/** Under the audit events: the chain integrity check and governed exports. */
export function AuditLogExtras() {
  const integrity = useApiRead(SLUG, ["integrity"], endpoints.auditIntegrity);
  const i = integrity.data;
  return (
    <div className="grid gap-3.5">
      <Panel title="Chain integrity" action={i && <Pill tone={i.tamperedSequences.length ? "red" : "green"}>{i.status}</Pill>}>
        {integrity.error && !i && <ErrorState message={integrity.error.message} onRetry={() => integrity.refetch()} />}
        {!i && !integrity.error && <RecordsSkeleton rows={1} label="Checking the chain…" />}
        {i && (
          <p className="m-0 p-[15px] text-[14px]">
            {i.checked} events checked up to #{i.headSeq ?? i.checked}.{" "}
            {i.tamperedSequences.length ? `Tampered: ${i.tamperedSequences.map((n) => `#${n}`).join(", ")}.` : "No tampering found."}
          </p>
        )}
      </Panel>
      <ActionList
        slug={SLUG}
        listKey="exports"
        title="Audit exports"
        fetch={() => endpoints.auditExports()}
        rowKey={(x) => x.reference}
        empty="No exports requested."
        columns={[
          { key: "reference", label: "Export" },
          { key: "status", label: "Status", render: (x) => <Status value={x.status} /> },
          { key: "approvalRef", label: "Approval", render: (x) => x.approvalRef || "—" },
          { key: "requestedBy", label: "Requested by", render: (x) => x.requestedBy || "—" },
          { key: "createdAt", label: "Requested", render: (x) => when(x.createdAt) || "—" },
        ]}
        actions={[
          {
            label: "Download",
            read: true,
            show: (x) => !/pending|rejected|expired/i.test(x.status),
            run: async (x) => downloadText(await endpoints.downloadAuditExport(x.reference)),
          },
        ]}
        create={{
          label: "Request export",
          title: "Request an audit export",
          description: "Exports go through the data export approval policy. Download it here once approved.",
          submitLabel: "Request export",
          fields: [
            { key: "purpose", label: "Purpose", type: "textarea", required: true, minLength: 10 },
            { key: "privileged", label: "Only privileged actions", type: "checkbox" },
          ],
          run: ({ purpose, privileged }) =>
            endpoints.requestAuditExport({ purpose: String(purpose), format: "CSV", filter: privileged ? { privileged: true } : undefined }),
        }}
      />
    </div>
  );
}
