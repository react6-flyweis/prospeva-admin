"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Pill } from "@/components/common/display";
import { DetailsSkeleton, TextSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { useFcWorkspace } from "@/lib/api/queries";
import type { ControlRecord, FcRequest } from "@/lib/api/schemas";
import { isDraft } from "@/lib/feature-configure";
import { useReadOnly } from "@/lib/navigation";
import { useUI } from "@/lib/stores/ui";
import { RequestForm } from "./request-form";
import { RequestList } from "./request-list";
import { RequestView } from "./request-view";

const DEFAULT_STEPS = ["Draft", "Review request", "Saved for independent review"];

/** Mounts the Feature Controls Configure sheet for the card picked in the UI store. */
export function ConfigureSheetHost() {
  const service = useUI((s) => s.configure);
  const close = useUI((s) => s.closeConfigure);
  if (!service) return null;
  return <ConfigureSheet key={service.reference} service={service} onClose={close} />;
}

/**
 * GET /feature-controls/records/:serviceRef/workspace drives the sheet: title, subtitle, steps,
 * fields, checklist, attachment rules, footer and the service's saved requests.
 */
function ConfigureSheet({ service, onClose }: { service: ControlRecord; onClose: () => void }) {
  const ws = useFcWorkspace(service.reference);
  const readOnly = useReadOnly();
  // The request in the form or view: null = a new request. Kept by reference so refetches show fresh data.
  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState<FcRequest | null>(null);
  const w = ws.data;
  const selected = selectedRef ? (w?.requests.find((r) => r.reference === selectedRef) ?? (justSaved?.reference === selectedRef ? justSaved : null)) : null;

  const steps = w?.steps.length ? w.steps : DEFAULT_STEPS;
  const step = selected ? (selected.step ?? (isDraft(selected) ? 1 : steps.length)) : 1;
  const footer = w?.footer ?? w?.footerText;

  function open(r: FcRequest | null) {
    setJustSaved(null);
    setSelectedRef(r?.reference ?? null);
  }

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="record-sheet flex flex-col">
        <SheetHeader>
          <SheetTitle>{w?.title || (ws.isPending ? <TextSkeleton className="h-[21px] w-64" /> : `${service.title || service.reference} configuration`)}</SheetTitle>
          <SheetDescription>
            {w?.subtitle ?? service.reference}
            {w?.demo && (
              <Pill tone="blue" className="ml-2 align-middle">
                Demonstration
              </Pill>
            )}
          </SheetDescription>
        </SheetHeader>

        <div className="sheet-body grid flex-1 content-start gap-4">
          {ws.error && <ErrorState message={ws.error.message} onRetry={() => ws.refetch()} />}
          {ws.isPending && <DetailsSkeleton rows={6} label="Loading configuration…" />}
          {w && (
            <>
              {w.notice && (
                <p className="m-0 rounded-md border border-[#bfd3f1] bg-[#eaf2ff] px-3 py-2 text-[13px] text-[#163d78]" role="note">
                  {w.notice}
                </p>
              )}
              <Steps steps={steps} current={step} />
              <RequestList requests={w.requests} current={selectedRef ?? undefined} onOpen={open} />
              <div className="flex items-center justify-between gap-2">
                <h3 className="m-0 text-[15px] font-bold">{selected ? selected.reference : "New request"}</h3>
                {selected && (
                  <Button type="button" variant="outline" size="sm" onClick={() => open(null)}>
                    <Plus /> New request
                  </Button>
                )}
              </div>
              {selected && !isDraft(selected) ? (
                <RequestView request={selected} workspace={w} />
              ) : (
                <RequestForm
                  key={selected?.reference ?? "new"}
                  serviceRef={service.reference}
                  workspace={w}
                  request={selected}
                  readOnly={readOnly}
                  onSaved={(r) => {
                    setJustSaved(r);
                    setSelectedRef(r.reference);
                  }}
                  onDiscarded={() => open(null)}
                />
              )}
            </>
          )}
        </div>

        <SheetFooter className="border-t">
          {footer && <p className="m-0 text-[12px] text-[#67758b]">{footer}</p>}
          <Button type="button" variant="outline" onClick={onClose}>
            {w?.closeLabel || "Close"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

/** The three steps: Draft → Review request → Saved for independent review. */
function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="m-0 grid list-none gap-2 p-0 sm:grid-flow-col sm:auto-cols-fr" aria-label="Request steps">
      {steps.map((s, i) => {
        const n = i + 1;
        const state = n < current ? "done" : n === current ? "current" : "todo";
        return (
          <li
            key={s}
            aria-current={state === "current" ? "step" : undefined}
            className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-[12px] ${
              state === "current" ? "border-[#6ea0e4] bg-[#edf4ff] text-[#0b4599]" : state === "done" ? "border-[#a8d8b8] bg-[#eaf7ef] text-[#087c46]" : "text-[#67758b]"
            }`}
          >
            <span className="grid size-5 shrink-0 place-items-center rounded-full border text-[11px] font-bold">{n}</span>
            <span>{s}</span>
          </li>
        );
      })}
    </ol>
  );
}
