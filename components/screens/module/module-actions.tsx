"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { RecordPicker } from "@/components/common/record-picker";
import { ResultView } from "@/components/common/result-view";
import type { Screen, ScreenAction } from "@/lib/api/schemas";
import { useScreenAction } from "@/lib/api/queries";
import { screenActionFormSchema, type ScreenActionValues } from "@/lib/forms";
import { useGo, useReadOnly } from "@/lib/navigation";
import { REFERENCE_FIELDS } from "@/lib/reference-fields";
import { useUI } from "@/lib/stores/ui";
import { isObj } from "@/lib/values";

/** Response data worth showing after an action (handlers often return a report). */
const resultOf = (data: unknown) => (isObj(data) && "result" in data ? data.result : data);
const hasContent = (v: unknown) => (isObj(v) ? Object.keys(v).length > 0 : Array.isArray(v) ? v.length > 0 : v != null && v !== "");

function ScreenActionSheet({ screen, action, onClose }: { screen: Screen; action: ScreenAction; onClose: () => void }) {
  const readOnly = useReadOnly();
  const run = useScreenAction();
  const [result, setResult] = useState<unknown>(null);
  const isGet = action.route?.trim().startsWith("GET ");
  const form = useForm<ScreenActionValues>({
    resolver: zodResolver(screenActionFormSchema(action.fields)),
    defaultValues: { note: "", fields: Object.fromEntries(action.fields.map((f) => [f.key, ""])) },
  });
  const { isSubmitting, errors } = form.formState;

  const onSubmit = form.handleSubmit(async (v) => {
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

  return (
    <Sheet open onOpenChange={(o) => !o && !isSubmitting && onClose()}>
      <SheetContent className="record-sheet">
        <SheetHeader>
          <SheetTitle>{action.label}</SheetTitle>
          <SheetDescription>
            {action.requiresApproval ? "This creates a request that a second approver must confirm." : `Runs on ${screen.title}.`}
          </SheetDescription>
        </SheetHeader>
        <div className="sheet-body">
          {hasContent(result) ? (
            <>
              <ResultView value={result} />
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
            </>
          ) : (
            <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
              <fieldset disabled={isSubmitting || (readOnly && !isGet)} className="contents">
                {action.fields.map((f) => {
                  const id = `screen-action-${f.key}`;
                  const err = errors.fields?.[f.key];
                  return (
                    <Field key={f.key} className="form-field" data-invalid={!!err}>
                      <FieldLabel htmlFor={id} className="font-normal">
                        {f.label}
                        {!f.required && " (optional)"}
                      </FieldLabel>
                      {REFERENCE_FIELDS[f.key] ? (
                        <Controller
                          control={form.control}
                          name={`fields.${f.key}`}
                          render={({ field }) => (
                            <RecordPicker id={id} source={REFERENCE_FIELDS[f.key]} value={field.value ?? ""} onChange={field.onChange} invalid={!!err} />
                          )}
                        />
                      ) : f.options ? (
                        <Controller
                          control={form.control}
                          name={`fields.${f.key}`}
                          render={({ field }) => (
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger id={id} aria-invalid={!!err}>
                                <SelectValue placeholder="Choose…" />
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
                {run.error && (
                  <p className="form-error" role="alert">
                    {run.error.message}
                  </p>
                )}
                <div className="button-row" style={{ padding: "14px 0" }}>
                  <Button type="submit">
                    {isSubmitting && <Spinner />}
                    {isSubmitting ? "Running…" : isGet ? "Show" : action.requiresApproval ? "Submit for approval" : "Submit"}
                  </Button>
                  <Button type="button" variant="outline" onClick={onClose}>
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

/**
 * The screen's buttons. Links navigate and AI actions open ProspevaAI; the rest open a sheet that calls the API.
 * `skip` lists action keys a screen's extras handle with their own forms.
 */
export function ActionStrip({ screen, skip = [] }: { screen: Screen; skip?: string[] }) {
  const go = useGo();
  const openAI = useUI((s) => s.openAI);
  const [active, setActive] = useState<ScreenAction | null>(null);
  const actions = screen.actions.filter((a) => !skip.includes(a.key));
  if (!actions.length) return null;
  const hasPrimary = actions.some((x) => x.primary);
  const run = (a: ScreenAction) => {
    if (a.kind === "link" && a.target) go(a.target);
    else if (a.kind === "ai") openAI({ prompt: a.label, label: a.label });
    else setActive(a);
  };
  return (
    <>
      <div className="action-strip">
        {actions.map((a, i) => {
          // A route with a :param needs a specific row, so it can't run from the screen.
          const needsRow = a.kind === "route" && !!a.route?.includes("/:");
          return (
            <Button
              key={a.key}
              variant={a.primary || (i === 0 && !hasPrimary) ? "default" : "outline"}
              disabled={needsRow}
              title={needsRow ? "Run this from a record." : undefined}
              onClick={() => run(a)}
            >
              {a.label}
            </Button>
          );
        })}
      </div>
      {active && <ScreenActionSheet key={active.key} screen={screen} action={active} onClose={() => setActive(null)} />}
    </>
  );
}
