"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { CollapsiblePanel, Pill, Status, initials } from "@/components/common/display";
import { ResultView } from "@/components/common/result-view";
import { DetailsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import type { ControlRecord, RecordDetail } from "@/lib/api/schemas";
import { useRecord, useRecordAction } from "@/lib/api/queries";
import { recordActionSchema, type RecordActionValues } from "@/lib/forms";
import { humanize, pageByKey } from "@/lib/modules";
import { RECORD_DETAILS } from "@/components/screens/details";
import { useUI } from "@/lib/stores/ui";
import { isObj, str } from "@/lib/values";

/** Mounts the record sheet for the record selected in the UI store. */
export function RecordSheetHost() {
  const record = useUI((s) => s.record);
  const action = useUI((s) => s.recordAction);
  const closeRecord = useUI((s) => s.closeRecord);
  // Re-key per record and action so the form resets.
  return <RecordSheet key={`${record?.id ?? "none"}:${action ?? ""}`} record={record} initialAction={action} onClose={closeRecord} />;
}

function RecordSheet({ record, initialAction, onClose }: { record: ControlRecord | null; initialAction?: string; onClose: () => void }) {
  const detail = useRecord(record?.module, record?.reference, !!record?.hasDetail);
  const r = detail.data?.record ?? record;
  // Lists with their own detail route (approvals, audit events…) render their own body.
  const Custom = record ? RECORD_DETAILS[record.module] : undefined;

  return (
    <Sheet open={!!record} onOpenChange={(o) => !o && onClose()}>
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
            {/* Stack the detail cards (route, timeline, take action) with a gap between them. */}
            <div className="grid gap-3.5">
              {Custom ? (
                <Custom record={r} />
              ) : (
                <>
                  {detail.error && <ErrorState message={detail.error.message} onRetry={() => detail.refetch()} />}
                  {detail.data ? <DetailSections detail={detail.data} /> : <CellList record={r} />}
                  {detail.isFetching && !detail.data && <DetailsSkeleton rows={3} label="Loading latest details…" />}
                  {r.actions.length > 0 ? (
                    <RecordActionForm record={r} initialAction={initialAction} />
                  ) : (
                    <p className="muted" style={{ padding: "0 15px" }}>
                      No actions are available for this record with your role and its current status.
                    </p>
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

/** Before the detail loads (or for lists without one): the row's own fields. */
function CellList({ record: r }: { record: ControlRecord }) {
  return (
    <dl>
      <div>
        <dt>Reference</dt>
        <dd>{r.reference}</dd>
      </div>
      {Object.entries(r.cells).map(([k, v]) => (
        <div key={k}>
          <dt>{humanize(k)}</dt>
          <dd>{str(v) || "—"}</dd>
        </div>
      ))}
      {r.updatedAt && (
        <div>
          <dt>Last updated</dt>
          <dd>{new Date(r.updatedAt).toLocaleString()}</dd>
        </div>
      )}
    </dl>
  );
}

/** GET /<slug>/records/:ref: labelled sections, extra detail blocks (e.g. route) and the timeline. */
function DetailSections({ detail }: { detail: RecordDetail }) {
  const entries = Object.entries(detail.detail);
  const flags = Object.fromEntries(entries.filter(([, v]) => v === null || typeof v !== "object"));
  const blocks = entries.filter(([, v]) => v !== null && typeof v === "object");
  return (
    <>
      {detail.sections.map((s, i) => (
        <dl key={i} aria-label={s.title}>
          {s.fields.map((f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>{str(f.value) || "—"}</dd>
            </div>
          ))}
        </dl>
      ))}
      {/* Flags and single values share one card; each list or object (route, factors…) gets its own. */}
      {Object.keys(flags).length > 0 && (
        <CollapsiblePanel title="Details">
          <div className="sheet-body pt-0 pb-0">
            <ResultView value={flags} />
          </div>
        </CollapsiblePanel>
      )}
      {blocks.map(([k, v]) => (
        <CollapsiblePanel key={k} title={humanize(k)}>
          <div className={Array.isArray(v) ? "p-[15px]" : "sheet-body pt-0 pb-0"}>
            <ResultView value={v} />
          </div>
        </CollapsiblePanel>
      ))}
      {detail.timeline.length > 0 && (
        <CollapsiblePanel title="Timeline">
          <ul className="m-0 grid list-none gap-2 p-[15px] text-[12px]">
            {detail.timeline.map((t, i) => (
              <li key={i}>
                <b>{t.action}</b>
                {t.note && ` — ${t.note}`}
                <div className="text-[11px] text-[#728096]">
                  {[t.by, t.at && new Date(t.at).toLocaleString()].filter(Boolean).join(" • ")}
                </div>
              </li>
            ))}
          </ul>
        </CollapsiblePanel>
      )}
    </>
  );
}

/** The row's actions (filtered by the server for status and role). Some need a note; some go to a second approver. */
function RecordActionForm({ record, initialAction }: { record: ControlRecord; initialAction?: string }) {
  const act = useRecordAction();
  const [result, setResult] = useState<unknown>(null);
  const first = record.actions.find((a) => a.key === initialAction) ?? record.actions[0];
  const form = useForm<RecordActionValues>({
    resolver: zodResolver(recordActionSchema(record.actions)),
    defaultValues: { action: first.key, note: "" },
  });
  const actionKey = useWatch({ control: form.control, name: "action" });
  const action = record.actions.find((a) => a.key === actionKey) ?? first;
  const { isSubmitting, errors } = form.formState;

  const onSubmit = form.handleSubmit(async (v) => {
    setResult(null);
    try {
      const r = await act.mutateAsync({ module: record.module, reference: record.reference, action: v.action, label: action.label, note: v.note || undefined });
      form.setValue("note", "");
      // Show what the action returned (e.g. the route details or a sandbox test result).
      const out = isObj(r.data) && "result" in r.data ? r.data.result : null;
      if (out) setResult(out);
    } catch {
      // The mutation toasts and exposes the error below.
    }
  });

  return (
    <CollapsiblePanel title="Take action" defaultOpen={!!initialAction}>
      <form style={{ padding: "0 15px 15px" }} onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
        <fieldset disabled={isSubmitting} className="contents">
          <Field className="form-field">
            <FieldLabel htmlFor="record-action" className="font-normal">
              Action
            </FieldLabel>
            <Controller
              control={form.control}
              name="action"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange} disabled={isSubmitting}>
                  <SelectTrigger id="record-action">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {record.actions.map((a) => (
                      <SelectItem key={a.key} value={a.key}>
                        {a.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          {(action.to || action.requiresApproval) && (
            <p className="muted mx-0">
              {action.to && `Moves the status to ${action.to}. `}
              {action.requiresApproval && "A second person must approve it before it takes effect."}
            </p>
          )}
          <Field className="form-field" data-invalid={!!errors.note}>
            <FieldLabel htmlFor="record-note" className="font-normal">
              Note{action.requiresNote ? "" : " (optional)"}
            </FieldLabel>
            <Textarea id="record-note" placeholder="Reason, evidence or context for the audit log" aria-invalid={!!errors.note} {...form.register("note")} />
            <FieldError className="form-error" errors={[errors.note]} />
          </Field>
          {act.error && (
            <p className="form-error" role="alert">
              {act.error.message}
            </p>
          )}
          <Button type="submit">
            {isSubmitting && <Spinner />}
            {isSubmitting ? "Submitting…" : action.label}
          </Button>
        </fieldset>
      </form>
      {result != null && <div className="sheet-body pb-[15px]"><ResultView value={result} /></div>}
    </CollapsiblePanel>
  );
}
