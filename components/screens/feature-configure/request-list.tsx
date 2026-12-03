"use client";

import { Button } from "@/components/ui/button";
import { Status } from "@/components/common/display";
import type { FcRequest } from "@/lib/api/schemas";
import { isDraft } from "@/lib/feature-configure";

const when = (r: FcRequest) => {
  const at = r.updatedAt ?? r.createdAt;
  return at ? new Date(at).toLocaleString() : "";
};

/** The requests already saved for this service. Drafts open in the form; others open read-only. */
export function RequestList({ requests, current, onOpen }: { requests: FcRequest[]; current?: string; onOpen: (r: FcRequest) => void }) {
  if (!requests.length) return null;
  return (
    <section aria-label="Saved requests" className="grid gap-1.5">
      <h3 className="m-0 text-[13px] font-bold text-[#445971]">Saved requests</h3>
      <ul className="m-0 grid list-none gap-1 p-0">
        {requests.map((r) => (
          <li key={r.reference}>
            <Button
              type="button"
              variant={r.reference === current ? "secondary" : "ghost"}
              className="h-auto w-full justify-between gap-3 px-2 py-1.5 text-left font-normal"
              aria-current={r.reference === current || undefined}
              onClick={() => onOpen(r)}
            >
              <span className="min-w-0">
                <b className="block truncate text-[13px]">
                  {r.reference}
                  {r.affectedScope ? ` · ${r.affectedScope}` : ""}
                </b>
                <span className="block truncate text-[12px] text-[#728096]">
                  {[isDraft(r) ? "Edit draft" : "View", r.approvalRef && `Approval ${r.approvalRef}`, when(r)].filter(Boolean).join(" • ")}
                </span>
              </span>
              <Status value={r.status} />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
