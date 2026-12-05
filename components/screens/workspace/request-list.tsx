"use client";

import { Button } from "@/components/ui/button";
import { Status } from "@/components/common/display";
import type { WsRequest } from "@/lib/api/schemas";
import { isWsDraft } from "@/lib/workspace";

const when = (r: WsRequest) => {
  const at = r.updatedAt ?? r.createdAt;
  return at ? new Date(at).toLocaleString() : "";
};

/** Recent requests for this action (and record). Drafts open in the form; the rest open read-only. */
export function RequestList({ requests, current, onOpen }: { requests: WsRequest[]; current?: string; onOpen: (r: WsRequest) => void }) {
  if (!requests.length) return null;
  return (
    <section aria-label="Recent requests" className="grid gap-1.5">
      <h3 className="m-0 text-[13px] font-bold text-[#445971]">Recent requests</h3>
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
                  {r.record ? ` · ${r.record.title || r.record.reference}` : ""}
                </b>
                <span className="block truncate text-[12px] text-[#728096]">
                  {[isWsDraft(r) ? "Edit draft" : "View", r.approvalRef && `Approval ${r.approvalRef}`, r.createdBy, when(r)].filter(Boolean).join(" • ")}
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
