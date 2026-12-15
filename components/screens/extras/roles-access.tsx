"use client";

import { ActionList, noteField, reasonField } from "@/components/common/action-list";
import { Panel, Pill, Status } from "@/components/common/display";
import { SimpleTable } from "@/components/common/simple-table";
import { RecordsSkeleton } from "@/components/common/skeletons";
import { endpoints } from "@/lib/api/endpoints";
import { useApiRead } from "@/lib/api/queries";
import { humanize } from "@/lib/modules";
import { when } from "../details/detail-row";
import { DeliveryChannels } from "./delivery-channels";

const SLUG = "roles-access";

/** Under the roles: staff, invitations, email and SMS delivery (admin), sessions, sign-up requests and the permission matrix. */
export function RolesAccessExtras() {
  const matrix = useApiRead(SLUG, ["permissions"], endpoints.permissionMatrix);
  const roleOptions = (matrix.data?.roles ?? []).map((r) => ({ value: r.key, label: r.name }));
  const roleField = { key: "roleKey", label: "Role", type: "select" as const, required: true, options: roleOptions };

  return (
    <div className="grid gap-3.5">
      <ActionList
        slug={SLUG}
        listKey="staff"
        title="Staff"
        fetch={endpoints.staff}
        rowKey={(s) => s.id}
        columns={[
          { key: "fullName", label: "Name", render: (s) => s.fullName },
          { key: "username", label: "Username" },
          { key: "team", label: "Team" },
          { key: "displayRole", label: "Role" },
          { key: "mfa", label: "MFA", render: (s) => (s.mfaEnrolled ? "Enrolled" : <Pill tone="amber">Not enrolled</Pill>) },
          { key: "status", label: "Status", render: (s) => <Status value={s.status} /> },
        ]}
        actions={[
          { label: "Change role", fields: [roleField, reasonField()], title: (s) => `Change ${s.fullName}'s role`, run: (s, b) => endpoints.changeStaffRole(s.id, String(b.roleKey), String(b.reason)) },
          { label: "Suspend", show: (s) => s.status === "Active", fields: [reasonField()], title: (s) => `Suspend ${s.fullName}`, run: (s, b) => endpoints.suspendStaff(s.id, String(b.reason)) },
          { label: "Reinstate", show: (s) => s.status === "Suspended", fields: [reasonField()], title: (s) => `Reinstate ${s.fullName}`, run: (s, b) => endpoints.reinstateStaff(s.id, String(b.reason)) },
          {
            label: "Revoke access",
            destructive: true,
            show: (s) => s.status !== "Revoked",
            fields: [reasonField()],
            title: (s) => `Revoke ${s.fullName}'s access`,
            description: () => "Ends their sessions and removes access. This can't be undone here.",
            run: (s, b) => endpoints.revokeStaff(s.id, String(b.reason)),
          },
        ]}
      />
      <ActionList
        slug={SLUG}
        listKey="invitations"
        title="Staff invitations"
        fetch={endpoints.staffInvitations}
        rowKey={(i) => i.reference}
        empty="No invitations."
        columns={[
          { key: "recipientName", label: "Name" },
          { key: "email", label: "Email" },
          { key: "roleName", label: "Role", render: (i) => i.roleName || i.roleKey },
          { key: "scope", label: "Scope" },
          { key: "status", label: "Status", render: (i) => <Status value={i.status} /> },
          { key: "expiresAt", label: "Expires", render: (i) => when(i.expiresAt) || "—" },
        ]}
        actions={[
          { label: "Resend", show: (i) => i.status === "Issued", run: (i) => endpoints.resendInvitation(i.reference) },
          { label: "Revoke", destructive: true, show: (i) => i.status === "Issued", fields: [], title: (i) => `Revoke the invitation for ${i.email}?`, run: (i) => endpoints.revokeInvitation(i.reference) },
        ]}
        create={{
          label: "Invite staff",
          title: "Invite a staff member",
          description: "The role is fixed by the invitation; the recipient can't change it.",
          submitLabel: "Send invitation",
          fields: [
            { key: "recipientName", label: "Name", required: true },
            { key: "email", label: "Email", type: "email", required: true },
            roleField,
            { key: "scope", label: "Scope", required: true, placeholder: "e.g. Customer cases" },
            { key: "expiresInDays", label: "Expires in (days)", type: "number", defaultValue: "7" },
            { key: "note", label: "Note", type: "textarea" },
          ],
          run: (body) => endpoints.inviteStaff(body),
        }}
      />
      <DeliveryChannels />
      <ActionList
        slug={SLUG}
        listKey="sessions"
        title="Staff sessions"
        fetch={() => endpoints.staffSessions()}
        rowKey={(s) => s.sid}
        columns={[
          { key: "staff", label: "Staff", render: (s) => `${s.staff}${s.current ? " (you, here)" : ""}` },
          { key: "username", label: "Username" },
          { key: "ip", label: "IP", render: (s) => s.ip || "—" },
          { key: "lastSeenAt", label: "Last active", render: (s) => when(s.lastSeenAt) || "—" },
          { key: "expiresAt", label: "Expires", render: (s) => when(s.expiresAt) || "—" },
        ]}
        actions={[{ label: "Revoke", destructive: true, show: (s) => !s.current, fields: [reasonField()], title: (s) => `Sign ${s.staff} out of this session`, run: (s, b) => endpoints.revokeSession(s.sid, String(b.reason)) }]}
      />
      <ActionList
        slug={SLUG}
        listKey="access-requests"
        title="Access requests"
        fetch={endpoints.accessRequests}
        rowKey={(r) => r.reference}
        empty="No sign-up requests waiting."
        columns={[
          { key: "reference", label: "Request" },
          { key: "fullName", label: "Name", render: (r) => r.fullName || r.username || "—" },
          { key: "email", label: "Email", render: (r) => r.email || "—" },
          { key: "team", label: "Team", render: (r) => r.team || "—" },
          { key: "status", label: "Status", render: (r) => <Status value={r.status} /> },
        ]}
        actions={[
          {
            label: "Approve",
            fields: [roleField, { key: "scope", label: "Scope", required: true }, noteField()],
            title: (r) => `Approve ${r.fullName || r.reference}`,
            run: (r, b) => endpoints.approveAccessRequest(r.reference, { roleKey: String(b.roleKey), scope: String(b.scope), note: String(b.note) }),
          },
          { label: "Return", fields: [noteField("What to fix")], title: (r) => `Return ${r.reference} to the requester`, run: (r, b) => endpoints.returnAccessRequest(r.reference, String(b.note)) },
          { label: "Reject", destructive: true, fields: [noteField()], title: (r) => `Reject ${r.reference}`, run: (r, b) => endpoints.rejectAccessRequest(r.reference, String(b.note)) },
        ]}
      />
      <Panel title="Permission matrix">
        {!matrix.data ? (
          <RecordsSkeleton rows={2} label="Loading permissions…" />
        ) : (
          <>
            <SimpleTable
              label="Permission matrix"
              rows={matrix.data.roles}
              rowKey={(r) => r.key}
              columns={[
                { key: "name", label: "Role", render: (r) => `${r.name}${r.privileged ? " (privileged)" : ""}` },
                ...Object.keys(matrix.data.permissions).map((p) => ({
                  key: p,
                  label: humanize(p),
                  render: (r: (typeof matrix.data.roles)[number]) => (r.grants[p] ? "✓" : "—"),
                })),
              ]}
            />
            {matrix.data.principle && <p className="muted">{matrix.data.principle}</p>}
          </>
        )}
      </Panel>
    </div>
  );
}
