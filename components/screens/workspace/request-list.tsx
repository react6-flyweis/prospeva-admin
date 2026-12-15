"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Status } from "@/components/common/display";
import { RecordRowsSkeleton } from "@/components/common/skeletons";
import { useWorkspaceRequests } from "@/lib/api/queries";
import type { WsRequest } from "@/lib/api/schemas";
import { isWsDraft, WS_STATUSES } from "@/lib/workspace";

const ALL = "all";

const when = (r: WsRequest) => {
  const at = r.updatedAt ?? r.createdAt;
  return at ? new Date(at).toLocaleString() : "";
};

type Props = {
  screen: string;
  action: string;
  record?: string;
  /** The workspace's recent requests for this action (and record), shown while no filter is set. */
  requests: WsRequest[];
  current?: string;
  onOpen: (r: WsRequest) => void;
};

/**
 * Recent requests for this action (and record). A status or "Only mine" filter lists them from
 * GET /workspace/requests instead. Drafts open in the form; the rest open read-only.
 */
export function RequestList({ screen, action, record, requests, current, onOpen }: Props) {
  const [status, setStatus] = useState(ALL);
  const [mine, setMine] = useState(false);
  const filtered = status !== ALL || mine;
  const list = useWorkspaceRequests(screen, { action, record, status: status === ALL ? undefined : status, mine, limit: 10 }, filtered);
  if (!requests.length && !filtered) return null;

  const shown = filtered ? (list.data?.docs ?? []) : requests;
  const statuses = [...new Set([...WS_STATUSES, ...requests.map((r) => r.status)])];
  const more = filtered && list.data && list.data.totalDocs > shown.length ? list.data.summary : "";

  return (
    <section aria-label="Recent requests" className="grid gap-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 text-[13px] font-bold text-[#445971]">Recent requests</h3>
        <div className="flex items-center gap-3">
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger size="sm" className="h-8 min-w-[130px] text-[13px]" aria-label="Request status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All statuses</SelectItem>
              {statuses.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Label className="flex items-center gap-1.5 text-[13px] font-normal">
            <Checkbox checked={mine} onCheckedChange={(v) => setMine(v === true)} />
            Only mine
          </Label>
        </div>
      </div>
      {filtered && list.isPending ? (
        <RecordRowsSkeleton rows={2} label="Loading requests…" bordered={false} />
      ) : list.error && filtered ? (
        <p className="m-0 text-[13px] text-[#c52b3b]">{list.error.message}</p>
      ) : !shown.length ? (
        <p className="muted m-0 text-[13px]">{list.data?.empty || "No requests match these filters."}</p>
      ) : (
        <ul className="m-0 grid list-none gap-1 p-0" aria-busy={filtered && list.isFetching}>
          {shown.map((r) => (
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
      )}
      {more && <p className="muted m-0 text-[12px]">{more}</p>}
    </section>
  );
}
