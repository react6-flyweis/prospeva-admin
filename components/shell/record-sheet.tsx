"use client";

import { useMemo } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Pill, Status, initials } from "@/components/common/display";
import { DetailsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import type { ControlRecord } from "@/lib/api/schemas";
import { useRecord } from "@/lib/api/queries";
import { humanize, pageByKey } from "@/lib/modules";
import { RECORD_DETAILS } from "@/components/screens/details";
import { useUI } from "@/lib/stores/ui";
import { useLastValue } from "@/lib/use-sheet";
import { CellList, DetailSummary } from "./record-detail-view";
import { RecordControls } from "./record-controls";

/** Mounts the record sheet for the record selected in the UI store. */
export function RecordSheetHost() {
  const record = useUI((s) => s.record);
  const action = useUI((s) => s.recordAction);
  const closeRecord = useUI((s) => s.closeRecord);
  // Keep showing the last record while the sheet animates closed; re-key per record and action so the sheets reset.
  const current = useMemo(() => (record ? { record, action } : null), [record, action]);
  const shown = useLastValue(current);
  return (
    <RecordSheet
      key={`${shown?.record.id ?? "none"}:${shown?.action ?? ""}`}
      open={!!record}
      record={shown?.record ?? null}
      initialAction={shown?.action}
      onClose={closeRecord}
    />
  );
}

/** A record's summary and details, then its connected controls; timeline, blocks and actions open in sheets over it. */
function RecordSheet({ open, record, initialAction, onClose }: { open: boolean; record: ControlRecord | null; initialAction?: string; onClose: () => void }) {
  // Lists with their own detail route (approvals, audit events, applications…) render their own body and load it themselves.
  const Custom = record ? RECORD_DETAILS[record.module] : undefined;
  const detail = useRecord(record?.module, record?.reference, !!record?.hasDetail && !Custom);
  const r = detail.data?.record ?? record;
  const loading = detail.isPending && detail.fetchStatus === "fetching";

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="record-sheet">
        <SheetHeader>
          <SheetTitle>{r?.title || r?.reference || "Record details"}</SheetTitle>
          <SheetDescription>{r ? `${r.reference} • ${pageByKey(r.module)?.name ?? humanize(r.module)}` : ""}</SheetDescription>
        </SheetHeader>
        {r && (
          <div className="sheet-body">
            <div className="identity-card">
              <div className="avatar large">{initials(r.title || r.reference)}</div>
              <div>
                <h3>{r.title || r.reference}</h3>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {r.status && <Status value={r.status} />}
                  {r.severity && <Status value={r.severity} />}
                  {r.isOpen && <Pill tone="amber">Open</Pill>}
                </div>
              </div>
            </div>
            <div className="grid gap-3.5">
              {Custom ? (
                <Custom record={r} />
              ) : (
                <>
                  {detail.error && <ErrorState message={detail.error.message} onRetry={() => detail.refetch()} />}
                  {/* While the detail loads, a skeleton rather than the row's own fields, so nothing is swapped out under the reader. */}
                  {loading ? (
                    <DetailsSkeleton rows={5} label="Loading details…" />
                  ) : (
                    <>
                      {detail.data ? <DetailSummary detail={detail.data} /> : <CellList record={r} />}
                      <RecordControls record={r} detail={detail.data} initialAction={initialAction} />
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
