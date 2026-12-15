"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DetailsSkeleton, TextSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { Steps } from "@/components/common/steps";
import { useWorkspace } from "@/lib/api/queries";
import type { WsCheck, WsRequest } from "@/lib/api/schemas";
import { useReadOnly } from "@/lib/navigation";
import { useUI, type WorkspaceTarget } from "@/lib/stores/ui";
import { useLastValue } from "@/lib/use-sheet";
import { isWsDraft, isWsView } from "@/lib/workspace";
import { CheckResult } from "./check-result";
import { RecordContext } from "./record-context";
import { RequestForm } from "./request-form";
import { RequestList } from "./request-list";
import { RequestView } from "./request-view";
import { WorkspaceView } from "./workspace-view";

const DEFAULT_STEPS = ["Complete details", "Review request", "Saved for independent review"];

/** Mounts the workspace sheet for the target in the UI store. Mounted after the record sheet, so it opens over it. */
export function WorkspaceSheetHost() {
  const target = useUI((s) => s.workspace);
  const close = useUI((s) => s.closeWorkspace);
  // Keep showing the last target while the sheet animates closed.
  const shown = useLastValue(target);
  if (!shown) return null;
  return <WorkspaceSheet key={shown.id} open={!!target} target={shown} onClose={close} />;
}

/**
 * GET /<screen>/workspace drives the sheet: title, steps, the record and its context, the form, footer and
 * recent requests. A request is a review record only; nothing changes when it is approved.
 */
function WorkspaceSheet({ open, target, onClose }: { open: boolean; target: WorkspaceTarget; onClose: () => void }) {
  const readOnly = useReadOnly();
  // The record the sheet shows; picking another reloads the workspace for it.
  const [record, setRecord] = useState(target.record);
  const ws = useWorkspace(target.screen, target.action, record || undefined);
  const w = ws.data;
  // The request in the form or view: null = a new request. Looked up by reference so refetches show fresh data.
  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  // The last request saved or opened: one just saved, or one from a filtered list, may not be among the workspace's recent requests.
  const [known, setKnown] = useState<WsRequest | null>(null);
  const [check, setCheck] = useState<WsCheck | null>(null);
  const selected = selectedRef ? (w?.requests.find((r) => r.reference === selectedRef) ?? (known?.reference === selectedRef ? known : null)) : null;

  const view = !!w && isWsView(w);
  const closeLabel = w?.buttons.find((b) => b.key === "close")?.label || w?.form.close || "Close";
  const steps = w?.steps.length ? w.steps.map((s) => s.label) : DEFAULT_STEPS;
  const step = selected ? (selected.step ?? (isWsDraft(selected) ? 1 : steps.length)) : check?.ready ? 2 : 1;

  function openRequest(r: WsRequest | null) {
    setKnown(r);
    setCheck(null);
    setSelectedRef(r?.reference ?? null);
    if (r?.record && r.record.reference !== record) setRecord(r.record.reference);
  }

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="record-sheet flex flex-col">
        <SheetHeader>
          <SheetTitle>{w?.title || (ws.isPending ? <TextSkeleton className="h-[21px] w-64" /> : "Workspace")}</SheetTitle>
          <SheetDescription>
            {w?.subtitle ?? ""}
          </SheetDescription>
        </SheetHeader>

        <div className="sheet-body grid flex-1 content-start gap-4 overflow-y-auto" aria-busy={ws.isFetching}>
          {ws.error && <ErrorState message={ws.error.message} onRetry={() => ws.refetch()} />}
          {ws.isPending && <DetailsSkeleton rows={6} label="Loading workspace…" />}
          {w && view && (
            <WorkspaceView screen={target.screen} workspace={w} record={record ?? ""} onRecord={setRecord} lockRecord={!!target.record} />
          )}
          {w && !view && (
            <>
              <Steps steps={steps} current={step} />
              <RequestList
                screen={target.screen}
                action={w.action.key}
                record={record || undefined}
                requests={w.requests}
                current={selectedRef ?? undefined}
                onOpen={openRequest}
              />
              {selected && (
                <div className="flex items-center justify-between gap-2">
                  <h3 className="m-0 text-[15px] font-bold">{selected.reference}</h3>
                  <Button type="button" variant="outline" size="sm" onClick={() => openRequest(null)}>
                    <Plus /> New request
                  </Button>
                </div>
              )}
              {selected && !isWsDraft(selected) ? (
                <RequestView screen={target.screen} request={selected} workspace={w} />
              ) : (
                <RequestForm
                  key={selected?.reference ?? "new"}
                  screen={target.screen}
                  workspace={w}
                  request={selected}
                  readOnly={readOnly}
                  lockRecord={!!target.record}
                  context={w.context && w.record ? <RecordContext context={w.context} action={w.action.key} /> : undefined}
                  onRecord={(ref) => {
                    setCheck(null);
                    setRecord(ref);
                  }}
                  onSaved={(r) => {
                    setCheck(null);
                    setKnown(r);
                    setSelectedRef(r.reference);
                  }}
                  onDiscarded={() => openRequest(null)}
                  onChecked={setCheck}
                />
              )}
              {check && <CheckResult check={check} />}
            </>
          )}
        </div>

        <SheetFooter className="border-t">
          {w?.form.footer && <p className="m-0 text-[12px] text-[#67758b]">{w.form.footer}</p>}
          <Button type="button" variant="outline" onClick={onClose}>
            {closeLabel}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
