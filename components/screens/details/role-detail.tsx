"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ActionDialog } from "@/components/common/action-dialog";
import { noteField } from "@/components/common/action-list";
import { Pill, Status } from "@/components/common/display";
import { DetailsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { endpoints } from "@/lib/api/endpoints";
import type { ControlRecord } from "@/lib/api/schemas";
import { useApiRead, useApiWrite } from "@/lib/api/queries";
import { humanize } from "@/lib/modules";
import { useReadOnly } from "@/lib/navigation";
import { DetailRow } from "./detail-row";

const SLUG = "roles-access";

/** GET /roles-access/roles/:key: what the role may do, who holds it, and a recorded least-privilege review. */
export function RoleDetailView({ record }: { record: ControlRecord }) {
  const readOnly = useReadOnly();
  const res = useApiRead(SLUG, ["role", record.reference], () => endpoints.roleDetail(record.reference));
  const review = useApiWrite(SLUG, { inlineErrors: true });
  const [reviewing, setReviewing] = useState(false);

  if (res.error && !res.data) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!res.data) return <DetailsSkeleton rows={5} label="Loading role…" />;
  const { role, permissionDetail, members } = res.data;

  return (
    <div className="grid gap-3.5">
      <dl className="m-0">
        <DetailRow label="Role" value={role.title} />
        <DetailRow label="Status" value={role.status && <Status value={role.status} />} />
        <DetailRow label="Privileged" value={role.privileged ? "Yes" : "No"} />
        <DetailRow label="Screens" value={role.modules.includes("*") ? "All screens" : role.modules.map(humanize).join(", ")} />
      </dl>
      <section aria-label="Permissions">
        <h3 className="m-0 mb-2 text-[13px] font-bold text-[#445971]">Permissions</h3>
        <ul className="m-0 grid list-none gap-1.5 p-0 text-[13px]">
          {permissionDetail.map((p) => (
            <li key={p.permission}>
              <b>{humanize(p.permission)}</b> · {p.description}
            </li>
          ))}
        </ul>
      </section>
      <section aria-label="Members">
        <h3 className="m-0 mb-2 text-[13px] font-bold text-[#445971]">Members ({members.length})</h3>
        <ul className="m-0 grid list-none gap-1.5 p-0 text-[13px]">
          {members.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-2">
              <span>
                {m.fullName} <span className="text-[#67758b]">· {m.team}</span>
              </span>
              {m.mfaEnrolled === false ? <Pill tone="amber">No MFA</Pill> : <Status value={m.status} />}
            </li>
          ))}
        </ul>
      </section>
      <div>
        <Button variant="outline" disabled={readOnly} onClick={() => setReviewing(true)}>
          Record access review
        </Button>
      </div>
      {reviewing && (
        <ActionDialog
          title={`Review ${role.title}`}
          description="Records that you checked this role's permissions and members (least privilege)."
          fields={[noteField("Review notes")]}
          submitLabel="Record review"
          onSubmit={(body) => review.mutateAsync(() => endpoints.reviewRole(role.key, String(body.note)))}
          onClose={() => setReviewing(false)}
        />
      )}
    </div>
  );
}
