"use client";

import { ActionList, noteField } from "@/components/common/action-list";
import { Panel, Pill, Status } from "@/components/common/display";
import { SimpleTable } from "@/components/common/simple-table";
import { DetailsSkeleton, RecordsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { endpoints } from "@/lib/api/endpoints";
import { useApiRead } from "@/lib/api/queries";
import { DetailRow, when } from "../details/detail-row";

const SLUG = "employers";

/** Under the employer events: sync health, the directory, attendance corrections and employer invitations. */
export function EmployersExtras() {
  // Corrections are proposed against a synced event.
  const events = useApiRead(SLUG, ["live-events-choices"], () => endpoints.records(SLUG, { group: "liveEvents", limit: 100 }));
  const eventOptions = (events.data?.docs ?? []).map((e) => ({ value: e.reference, label: `${e.reference} · ${e.title} (${e.status})` }));

  return (
    <div className="grid gap-3.5">
      <SyncPanel />
      <ActionList
        slug={SLUG}
        listKey="directory"
        title="Employer directory"
        fetch={endpoints.employerDirectory}
        rowKey={(e) => e.employerId}
        columns={[
          { key: "name", label: "Employer" },
          { key: "workforce", label: "Workforce", render: (e) => e.workforce ?? "—" },
          { key: "payrollReady", label: "Payroll ready", render: (e) => `${e.payrollReady ?? "—"}${e.held ? ` (${e.held} held)` : ""}` },
          { key: "linkedAccounts", label: "Linked accounts" },
          { key: "reliabilityScore", label: "Reliability", render: (e) => e.reliabilityScore ?? "—" },
          {
            key: "syncStatus",
            label: "Sync",
            render: (e) => (
              <span className="flex flex-wrap gap-1">
                <Status value={e.syncStatus} />
                {e.creditOffersRestricted && <Pill tone="amber">Credit restricted</Pill>}
              </span>
            ),
          },
        ]}
        actions={[{ label: "View", view: (e) => <EmployerView id={e.employerId} />, title: (e) => e.name }]}
      />
      <ActionList
        slug={SLUG}
        listKey="corrections"
        title="Attendance corrections"
        fetch={endpoints.employerCorrections}
        rowKey={(c) => c.reference}
        empty="No corrections proposed."
        columns={[
          { key: "reference", label: "Correction" },
          { key: "employee", label: "Employee", render: (c) => `${c.employee} · ${c.employer}` },
          { key: "eventRef", label: "Event" },
          { key: "proposedChange", label: "Change" },
          { key: "reason", label: "Reason" },
          { key: "status", label: "Status", render: (c) => <Status value={c.status} /> },
        ]}
        actions={[
          { label: "Approve", show: (c) => /proposed|review/i.test(c.status), fields: [], title: (c) => `Approve ${c.reference}?`, description: () => "The original event is kept alongside the correction.", run: (c) => endpoints.approveCorrection(c.reference) },
          { label: "Reject", destructive: true, show: (c) => /proposed|review/i.test(c.status), fields: [noteField()], title: (c) => `Reject ${c.reference}`, run: (c, b) => endpoints.rejectCorrection(c.reference, String(b.note)) },
        ]}
        create={{
          label: "Propose correction",
          title: "Propose an attendance correction",
          description: "The employee can see the correction, and the original event is preserved.",
          submitLabel: "Propose",
          fields: [
            { key: "eventRef", label: "Event", type: "select", required: true, options: eventOptions },
            { key: "proposedChange", label: "Proposed change", required: true, placeholder: "e.g. Clock-in 8:04 AM" },
            { key: "reason", label: "Reason", type: "textarea", required: true },
            { key: "evidence", label: "Evidence", placeholder: "e.g. Device log DL-77" },
          ],
          run: (b) => endpoints.proposeCorrection({ eventRef: String(b.eventRef), proposedChange: String(b.proposedChange), reason: String(b.reason), evidence: b.evidence as string | undefined }),
        }}
      />
      <ActionList
        slug={SLUG}
        listKey="invitations"
        title="Employer invitations"
        fetch={endpoints.employerInvitations}
        rowKey={(i) => i.reference}
        empty="No employers invited."
        columns={[
          { key: "company", label: "Company" },
          { key: "contact", label: "Contact", render: (i) => `${i.contact} · ${i.contactEmail}` },
          { key: "invitedBy", label: "Invited by" },
          { key: "createdAt", label: "Sent", render: (i) => when(i.createdAt) || "—" },
          { key: "status", label: "Status", render: (i) => <Status value={i.status} /> },
        ]}
        create={{
          label: "Invite employer",
          title: "Invite an employer",
          submitLabel: "Send invitation",
          fields: [
            { key: "companyName", label: "Company", required: true },
            { key: "contactName", label: "Contact name", required: true },
            { key: "contactEmail", label: "Contact email", type: "email", required: true },
            { key: "expectedEmployees", label: "Expected employees", type: "number" },
          ],
          run: (b) =>
            endpoints.inviteEmployer({
              companyName: String(b.companyName),
              contactName: String(b.contactName),
              contactEmail: String(b.contactEmail),
              expectedEmployees: b.expectedEmployees as number | undefined,
            }),
        }}
      />
    </div>
  );
}

function SyncPanel() {
  const res = useApiRead(SLUG, ["sync-status"], endpoints.employerSync);
  const d = res.data;
  return (
    <Panel title="Event synchronization" action={d && <Pill tone={d.automaticSynchronization ? "green" : "amber"}>{d.automaticSynchronization ? "Automatic" : "Manual"}</Pill>}>
      {res.error && !d && <ErrorState message={res.error.message} onRetry={() => res.refetch()} />}
      {!d && !res.error && <RecordsSkeleton rows={2} label="Loading sync status…" />}
      {d && (
        <>
          <p className="m-0 px-[15px] pt-[12px] text-[14px]">
            {d.message}.{" "}
            {Object.entries(d.eventsByState)
              .map(([state, n]) => `${n} ${state.toLowerCase()}`)
              .join(" · ")}
          </p>
          <SimpleTable
            label="Employer connections"
            rows={d.connections}
            rowKey={(c) => c.employer}
            columns={[
              { key: "employer", label: "Employer" },
              { key: "linked", label: "Linked" },
              { key: "status", label: "Status", render: (c) => <Status value={c.status} /> },
            ]}
          />
          {d.rule && <p className="muted m-0 px-[15px] pb-[15px]">{d.rule}</p>}
        </>
      )}
    </Panel>
  );
}

/** GET /employers/directory/:id: officers, connected systems and the reliability score. */
function EmployerView({ id }: { id: string }) {
  const res = useApiRead(SLUG, ["employer", id], () => endpoints.employer(id));
  if (res.error && !res.data) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!res.data) return <DetailsSkeleton rows={6} label="Loading employer…" />;
  const { employer: e, officers, connectedSystems, reliability } = res.data;
  return (
    <div className="grid gap-3.5 text-[13px]">
      <dl className="m-0">
        <DetailRow label="Verified since" value={e.verifiedSince} />
        <DetailRow label="Workforce" value={e.workforce} />
        <DetailRow label="Linked accounts" value={e.linkedAccounts} />
        <DetailRow label="Sync" value={<Status value={e.syncStatus} />} />
        <DetailRow label="Credit offers" value={e.creditOffersRestricted ? "Restricted" : "Allowed"} />
      </dl>
      <section aria-label="Officers">
        <h3 className="m-0 mb-2 text-[13px] font-bold text-[#445971]">Officers</h3>
        <ul className="m-0 grid list-none gap-1.5 p-0">
          {officers.map((o) => (
            <li key={o.name}>
              {o.name} · {o.role} · {o.status}
            </li>
          ))}
        </ul>
      </section>
      {connectedSystems.length > 0 && (
        <section aria-label="Connected systems">
          <h3 className="m-0 mb-2 text-[13px] font-bold text-[#445971]">Connected systems</h3>
          <ul className="m-0 grid list-none gap-1.5 p-0">
            {connectedSystems.map((s) => (
              <li key={s.name}>
                {s.name} · {s.scope} · {s.status}
                {s.connectedOn && ` since ${s.connectedOn}`}
              </li>
            ))}
          </ul>
        </section>
      )}
      {reliability && (
        <section aria-label="Reliability">
          <h3 className="m-0 mb-2 text-[13px] font-bold text-[#445971]">
            Reliability {reliability.score ?? "—"} · {reliability.status}
          </h3>
          <ul className="m-0 grid list-none gap-1.5 p-0">
            {reliability.factors.map((f) => (
              <li key={f.key}>
                <b>{f.label}</b> {f.value ?? "—"} (weight {f.weight ?? "—"}%){f.note && ` · ${f.note}`}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
