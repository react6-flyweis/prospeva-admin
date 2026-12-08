"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ActionDialog } from "@/components/common/action-dialog";
import { noteField } from "@/components/common/action-list";
import { Status } from "@/components/common/display";
import { DetailsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { RecordControls } from "@/components/shell/record-controls";
import { Timeline } from "@/components/shell/record-detail-view";
import { endpoints } from "@/lib/api/endpoints";
import type { ApplicationDetail, ControlRecord } from "@/lib/api/schemas";
import { useApiRead, useApiWrite } from "@/lib/api/queries";
import type { DialogField } from "@/lib/forms";
import { humanize } from "@/lib/modules";
import { useReadOnly } from "@/lib/navigation";
import { DetailRow, when } from "./detail-row";

const SLUG = "applications";
const DOCUMENT_STATUSES = ["Verified", "Received", "Missing"];

type App = ApplicationDetail["application"];
type Dialog = {
  title: string;
  description?: string;
  fields: DialogField[];
  submitLabel: string;
  destructive?: boolean;
  run: (body: Record<string, unknown>) => Promise<{ status: number; message: string; data: unknown }>;
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section aria-label={title}>
    <h3 className="m-0 mb-2 text-[13px] font-bold text-[#445971]">{title}</h3>
    {children}
  </section>
);

const scalarEntries = (o: Record<string, unknown> | null | undefined) =>
  Object.entries(o ?? {}).filter(([, v]) => ["string", "number", "boolean"].includes(typeof v)) as [string, string | number | boolean][];

/**
 * GET /applications/records/:ref: an employer or business signup. Staff verify each check and document,
 * may ask for more documents or link the portal user, then approve (two approvers) or reject.
 */
export function ApplicationDetailView({ record }: { record: ControlRecord }) {
  const ref = record.reference;
  const readOnly = useReadOnly();
  const res = useApiRead(SLUG, ["application", ref], () => endpoints.applicationDetail(ref));
  const candidates = useApiRead(SLUG, ["portal-candidates"], endpoints.portalCandidates, !readOnly);
  const write = useApiWrite(SLUG, { inlineErrors: true });
  const [dialog, setDialog] = useState<Dialog | null>(null);

  if (res.error && !res.data) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!res.data) return <DetailsSkeleton rows={6} label="Loading application…" />;
  const a: App = res.data.application;
  const decided = /approved|rejected/i.test(a.status);
  const missing = a.documents.filter((d) => /missing/i.test(d.status)).map((d) => d.name);
  const candidateOptions = (candidates.data?.candidates ?? []).map((c) => ({
    value: c.userId,
    label: [c.name, c.email, c.userType && humanize(c.userType.toLowerCase())].filter(Boolean).join(" · "),
  }));

  const checkDialog = (c: App["checks"][number]): Dialog => ({
    title: c.passed ? `Mark "${c.label}" as not passed` : `Mark "${c.label}" as passed`,
    fields: [noteField("Note", false)],
    submitLabel: c.passed ? "Mark not passed" : "Mark passed",
    run: (b) => endpoints.applicationCheck(ref, { key: c.key, passed: !c.passed, note: b.note ? String(b.note) : undefined }),
  });
  const documentDialog = (d: App["documents"][number]): Dialog => ({
    title: `Update ${d.name}`,
    fields: [{ key: "status", label: "Status", type: "select", required: true, options: DOCUMENT_STATUSES, defaultValue: DOCUMENT_STATUSES.includes(d.status) ? d.status : "" }],
    submitLabel: "Save",
    run: (b) => endpoints.applicationDocument(ref, { name: d.name, status: String(b.status) }),
  });

  return (
    <div className="grid gap-3.5">
      <dl className="m-0">
        <DetailRow label="Organization" value={a.title} />
        <DetailRow label="Portal" value={a.kind} />
        <DetailRow label="Type" value={a.businessType} />
        <DetailRow label="Contact" value={a.contact} />
        <DetailRow label="Email" value={a.contactEmail} />
        <DetailRow label="Phone" value={a.contactPhone} />
        <DetailRow label="License" value={a.licenseNumber} />
        <DetailRow label="Location" value={a.location} />
        <DetailRow label="Employees" value={a.employeesCount ?? ""} />
        <DetailRow label="Submitted" value={when(a.submitted)} />
        <DetailRow label="Portal user" value={a.portalUserId} />
      </dl>

      {a.checks.length > 0 && (
        <Section title="Verification checks">
          <ul className="m-0 grid list-none gap-2 p-0 text-[13px]">
            {a.checks.map((c) => (
              <li key={c.key} className="flex items-center justify-between gap-2">
                <span>
                  {c.label || humanize(c.key)}
                  {c.note && <span className="text-[#67758b]"> · {c.note}</span>}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <Status value={c.passed ? "Verified" : "Pending"} />
                  <Button size="sm" variant="outline" disabled={readOnly || decided} onClick={() => setDialog(checkDialog(c))}>
                    {c.passed ? "Undo" : "Mark passed"}
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {a.documents.length > 0 && (
        <Section title="Documents">
          <ul className="m-0 grid list-none gap-2 p-0 text-[13px]">
            {a.documents.map((d) => (
              <li key={d.name} className="flex items-center justify-between gap-2">
                <span>{d.name}</span>
                <span className="flex shrink-0 items-center gap-2">
                  <Status value={d.status || "Unknown"} />
                  <Button size="sm" variant="outline" disabled={readOnly || decided} onClick={() => setDialog(documentDialog(d))}>
                    Update
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {scalarEntries(a.decision).length > 0 && (
        <Section title="Decision">
          <dl className="m-0">
            {scalarEntries(a.decision).map(([k, v]) => (
              <DetailRow key={k} label={humanize(k)} value={typeof v === "boolean" ? (v ? "Yes" : "No") : String(v)} />
            ))}
          </dl>
        </Section>
      )}

      {a.history.length > 0 && (
        <Section title="History">
          <Timeline items={a.history.map((h) => ({ at: h.at, by: h.by, action: h.action ?? "", note: h.note }))} />
        </Section>
      )}

      {!decided && (
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={readOnly}
            onClick={() =>
              setDialog({
                title: `Approve ${a.title || ref}`,
                description: "Activates the workspace once every required check and document passes. A second approver must confirm it.",
                fields: [],
                submitLabel: "Approve",
                run: () => endpoints.approveApplication(ref),
              })
            }
          >
            Approve
          </Button>
          <Button
            variant="outline"
            disabled={readOnly}
            onClick={() =>
              setDialog({
                title: `Request documents for ${a.title || ref}`,
                fields: [
                  {
                    key: "documents",
                    label: "Documents",
                    type: "textarea",
                    required: true,
                    minLength: 2,
                    help: "One document per line.",
                    defaultValue: missing.join("\n"),
                  },
                ],
                submitLabel: "Request documents",
                run: (b) =>
                  endpoints.requestApplicationDocuments(
                    ref,
                    String(b.documents)
                      .split("\n")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  ),
              })
            }
          >
            Request documents
          </Button>
          <Button
            variant="outline"
            disabled={readOnly || !candidateOptions.length}
            onClick={() =>
              setDialog({
                title: "Link portal user",
                description: "The portal account that will use this workspace once it is approved.",
                fields: [{ key: "userId", label: "Portal user", type: "select", required: true, options: candidateOptions, defaultValue: a.portalUserId ?? "" }],
                submitLabel: "Link user",
                run: (b) => endpoints.linkPortalUser(ref, String(b.userId)),
              })
            }
          >
            Link portal user
          </Button>
          <Button
            variant="outline"
            disabled={readOnly}
            onClick={() =>
              setDialog({
                title: `Reject ${a.title || ref}`,
                fields: [noteField("Reason")],
                submitLabel: "Reject",
                destructive: true,
                run: (b) => endpoints.rejectApplication(ref, String(b.note)),
              })
            }
          >
            Reject
          </Button>
        </div>
      )}

      <RecordControls
        record={record}
        detail={{ record, sections: [], detail: {}, timeline: [], connectedControls: res.data.connectedControls }}
      />

      {dialog && (
        <ActionDialog
          title={dialog.title}
          description={dialog.description}
          fields={dialog.fields}
          submitLabel={dialog.submitLabel}
          destructive={dialog.destructive}
          onSubmit={(body) => write.mutateAsync(() => dialog.run(body))}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
