"use client";

import { useEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { TriangleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { RecordList } from "@/components/common/record-list";
import { RecordSummary } from "@/components/common/record-summary";
import { ResultView } from "@/components/common/result-view";
import type { ControlRecord, Screen, ScreenAction } from "@/lib/api/schemas";
import { useScreenAction } from "@/lib/api/queries";
import { screenActionFormSchema, type ScreenActionValues } from "@/lib/forms";
import { useReadOnly } from "@/lib/navigation";
import { REFERENCE_FIELDS } from "@/lib/reference-fields";
import { isObj } from "@/lib/values";

/** Response data worth showing after an action (handlers often return a report). */
const resultOf = (data: unknown) => (isObj(data) && "result" in data ? data.result : data);
const hasContent = (v: unknown) => (isObj(v) ? Object.keys(v).length > 0 : Array.isArray(v) ? v.length > 0 : v != null && v !== "");

/** Values to start with, e.g. the record the action was opened from. `records` holds the picked record per reference field. */
export type ScreenActionInitial = { fields?: Record<string, string>; records?: Record<string, ControlRecord> };

type Step = "edit" | "review";

/**
 * A screen action's form in a sheet. Writes go through two steps (complete details, then review)
 * before they are sent; read-only (GET) actions run straight away. Closing with unsaved input asks first.
 */
export function ScreenActionSheet({
  open = true,
  screen,
  action,
  initial,
  onClose,
}: {
  /** False while it animates closed; the parent keeps it mounted (see `useSheet`). */
  open?: boolean;
  screen: Screen;
  action: ScreenAction;
  initial?: ScreenActionInitial;
  onClose: () => void;
}) {
  const readOnly = useReadOnly();
  const run = useScreenAction();
  const [result, setResult] = useState<unknown>(null);
  const [step, setStep] = useState<Step>("edit");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const discardRef = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<Record<string, ControlRecord>>(initial?.records ?? {});
  const isGet = !!action.route?.trim().startsWith("GET ");
  const form = useForm<ScreenActionValues>({
    resolver: zodResolver(screenActionFormSchema(action.fields)),
    defaultValues: { note: "", fields: Object.fromEntries(action.fields.map((f) => [f.key, initial?.fields?.[f.key] ?? ""])) },
  });
  const { isSubmitting, isDirty, errors } = form.formState;
  const values = useWatch({ control: form.control });
  const done = hasContent(result);
  const unsaved = isDirty && !done;

  // Leaving the page (reload, closing the tab) with unsaved input asks the browser to confirm.
  useEffect(() => {
    if (!unsaved || !open) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved, open]);

  // The prompt sits at the top of the sheet: bring it into view and focus it, wherever the user had scrolled.
  useEffect(() => {
    if (!confirmDiscard) return;
    discardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    discardRef.current?.focus({ preventScroll: true });
  }, [confirmDiscard]);

  const requestClose = () => {
    if (isSubmitting) return;
    if (unsaved) setConfirmDiscard(true);
    else onClose();
  };

  const send = form.handleSubmit(async (v) => {
    // Field values go in the body as typed; numbers are sent as numbers.
    const fields = Object.fromEntries(
      action.fields.filter((f) => v.fields[f.key] !== "").map((f) => [f.key, f.type === "number" ? Number(v.fields[f.key]) : v.fields[f.key]]),
    );
    try {
      const r = await run.mutateAsync({
        module: screen.slug,
        action: action.key,
        label: action.label,
        route: action.kind === "route" ? action.route : undefined,
        body: { ...fields, ...(v.note ? { note: v.note } : {}) },
      });
      const out = resultOf(r.data);
      if (hasContent(out)) setResult(out);
      else onClose();
    } catch {
      // The mutation toasts and exposes the error below.
    }
  });
  const toReview = form.handleSubmit(() => setStep("review"));

  /** What a field shows in the review: a picked record's name, or the value as typed. */
  const display = (key: string) => {
    const v = values.fields?.[key] ?? "";
    const r = picked[key];
    return r && (r.reference === v || r.title === v) ? [r.reference, r.title].filter(Boolean).join(" · ") : v;
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && requestClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-[680px]">
        <SheetHeader>
          <SheetTitle>{action.label}</SheetTitle>
          <SheetDescription>
            {screen.title}
            {action.requiresApproval ? " · A second approver must confirm this request." : ""}
          </SheetDescription>
        </SheetHeader>
        <div className="grid gap-4 px-4 pb-5 leading-[1.55]">
          {confirmDiscard && (
            <Alert
              ref={discardRef}
              tabIndex={-1}
              className="scroll-mt-3 border-[#e4c67b] bg-[#fff4de] text-[#5c4200] focus:outline-3 focus:outline-offset-2 focus:outline-[#e0a400]"
            >
              <TriangleAlert aria-hidden="true" />
              <AlertTitle>Unsaved changes</AlertTitle>
              <AlertDescription className="text-[#6b5413]">
                <p className="m-0">Keep editing to send this request, or discard what you entered.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => setConfirmDiscard(false)}>
                    Keep editing
                  </Button>
                  <Button variant="destructive" size="sm" onClick={onClose}>
                    Discard changes
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}
          {!isGet && (
            <ol
              className="m-0 flex list-none justify-between gap-2.5 rounded-[7px] bg-[#edf4ff] p-3 text-[13px] text-[#315a8c] max-[650px]:flex-col [&>li[aria-current=step]]:font-bold [&>li[aria-current=step]]:text-[#0b3f86]"
              aria-label="Request steps"
            >
              <li aria-current={!done && step === "edit" ? "step" : undefined}>1. Complete details</li>
              <li aria-current={!done && step === "review" ? "step" : undefined}>2. Review request</li>
              <li aria-current={done ? "step" : undefined}>3. {action.requiresApproval ? "Sent for approval" : "Submitted"}</li>
            </ol>
          )}
          {done ? (
            <>
              {/* ResultView's lists are styled by the original .sheet-body rules; -mx-4 cancels its padding. */}
              <div className="sheet-body -mx-4">
                <ResultView value={result} />
              </div>
              <Button variant="outline" className="justify-self-start" onClick={onClose}>
                Close
              </Button>
            </>
          ) : step === "review" ? (
            <div className="rounded-[9px] border border-[#b7d1ef] bg-[#eff7ff] p-4">
              <h4 className="m-0 text-[15px] font-bold">Review before submitting</h4>
              <dl className="my-3">
                {[...action.fields.map((f) => [f.label, display(f.key)] as const), ["Note", values.note ?? ""] as const].map(([label, v]) => (
                  <div key={label} className="grid grid-cols-2 gap-3.5 border-b border-[#d6e4f5] py-2 last:border-b-0 max-[650px]:grid-cols-1 max-[650px]:gap-0.5">
                    <dt className="text-[13px] text-[#546b88]">{label}</dt>
                    <dd className="m-0 text-[13px] font-semibold [overflow-wrap:anywhere]">{v || "—"}</dd>
                  </div>
                ))}
              </dl>
              {run.error && (
                <p className="form-error" role="alert">
                  {run.error.message}
                </p>
              )}
              <div className="flex flex-wrap gap-2.5 pt-1">
                <Button onClick={send} disabled={isSubmitting || readOnly}>
                  {isSubmitting && <Spinner />}
                  {isSubmitting ? "Sending…" : action.requiresApproval ? "Submit for approval" : "Submit"}
                </Button>
                <Button variant="outline" onClick={() => setStep("edit")} disabled={isSubmitting}>
                  Edit details
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={isGet ? send : toReview} noValidate aria-busy={isSubmitting}>
              <fieldset disabled={isSubmitting || (readOnly && !isGet)} className="contents">
                {action.fields.map((f) => {
                  const id = `screen-action-${f.key}`;
                  const err = errors.fields?.[f.key];
                  const source = REFERENCE_FIELDS[f.key];
                  const record = picked[f.key];
                  const value = values.fields?.[f.key] ?? "";
                  return (
                    <Field key={f.key} className="form-field [&>*]:min-w-0" data-invalid={!!err}>
                      <FieldLabel htmlFor={id} className="font-normal">
                        {f.label}
                        {!f.required && " (optional)"}
                      </FieldLabel>
                      {source ? (
                        <Controller
                          control={form.control}
                          name={`fields.${f.key}`}
                          render={({ field }) => (
                            <RecordList
                              id={id}
                              source={source}
                              value={field.value ?? ""}
                              onChange={field.onChange}
                              onRecord={(r) => setPicked((p) => ({ ...p, [f.key]: r }))}
                              invalid={!!err}
                            />
                          )}
                        />
                      ) : f.options ? (
                        <Controller
                          control={form.control}
                          name={`fields.${f.key}`}
                          render={({ field }) => (
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger id={id} aria-invalid={!!err}>
                                <SelectValue placeholder={`Select ${f.label.toLowerCase()}`} />
                              </SelectTrigger>
                              <SelectContent>
                                {f.options!.map((o) => (
                                  <SelectItem key={o} value={o}>
                                    {o}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      ) : (
                        <Input id={id} type={f.type === "number" ? "number" : "text"} aria-invalid={!!err} {...form.register(`fields.${f.key}`)} />
                      )}
                      <FieldError className="form-error" errors={[err]} />
                      {record && value && (record.reference === value || record.title === value) && <RecordSummary record={record} />}
                    </Field>
                  );
                })}
                {!isGet && (
                  <Field className="form-field" data-invalid={!!errors.note}>
                    <FieldLabel htmlFor="screen-action-note" className="font-normal">
                      Note (optional)
                    </FieldLabel>
                    <Textarea id="screen-action-note" placeholder="Reason or context for the audit log" aria-invalid={!!errors.note} {...form.register("note")} />
                    <FieldError className="form-error" errors={[errors.note]} />
                  </Field>
                )}
                {isGet && run.error && (
                  <p className="form-error" role="alert">
                    {run.error.message}
                  </p>
                )}
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <Button type="submit">
                    {isSubmitting && <Spinner />}
                    {isGet ? (isSubmitting ? "Running…" : "Show") : "Continue to review"}
                  </Button>
                  <Button type="button" variant="outline" onClick={requestClose}>
                    Cancel
                  </Button>
                </div>
              </fieldset>
              {readOnly && !isGet && <p className="muted">Your role is read-only, so it can&apos;t run this.</p>}
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
