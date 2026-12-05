"use client";

import { useEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch, type Resolver, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { AttachmentField } from "@/components/screens/feature-configure/attachment-field";
import { ApiError } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { useWorkspaceCheck, useWorkspaceDiscard, useWorkspaceSave } from "@/lib/api/queries";
import type { WsCheck, WsField, WsRequest, WsWorkspace } from "@/lib/api/schemas";
import { wsRequestFormSchema } from "@/lib/forms";
import { bodyOf, checklistItems, dateBounds, fileRules, inputFields, saveBlob, valuesOf, type WsValues } from "@/lib/workspace";
import { RecordFinder } from "./record-finder";

type Intent = "draft" | "submit" | "check";

type Props = {
  screen: string;
  workspace: WsWorkspace;
  /** The draft being edited; null for a new request. */
  request: WsRequest | null;
  readOnly: boolean;
  /** The sheet was opened for this record (a row action or connected control): it can't be changed here. */
  lockRecord?: boolean;
  /** The picked record's summary, timeline and evidence, shown under the record. */
  context?: React.ReactNode;
  onRecord: (ref: string) => void;
  onSaved: (r: WsRequest) => void;
  onDiscarded: () => void;
  onChecked: (c: WsCheck | null) => void;
};

/**
 * The review request: record, the server's fields, checklist and attachment. "Run local scenario check"
 * asks the server to validate without saving; "Save draft" and "Review request" save (and send).
 */
export function RequestForm({ screen, workspace: w, request, readOnly, lockRecord, context, onRecord, onSaved, onDiscarded, onChecked }: Props) {
  const save = useWorkspaceSave();
  const discard = useWorkspaceDiscard();
  const check = useWorkspaceCheck();
  const fields = inputFields(w);
  const checklist = checklistItems(w);
  const recordField = w.form.fields.find((f) => f.type === "lookup");

  // Which button was pressed decides how strictly the form is checked.
  const intent = useRef<Intent>("draft");
  const [pressed, setPressed] = useState<Intent>("draft");
  const resolver: Resolver<WsValues> = (values, ctx, opts) =>
    zodResolver(
      wsRequestFormSchema(intent.current === "draft" ? "draft" : "submit", fields, checklist, {
        needsRecord: w.action.needsRecord,
        hasSavedAttachment: !!request?.attachment,
      }),
    )(values, ctx, opts);
  const form = useForm<WsValues>({ resolver, defaultValues: valuesOf(w, request, w.record?.reference ?? "") });
  const { isSubmitting, errors } = form.formState;
  const busy = isSubmitting || discard.isPending || check.isPending;
  const [picked, removed] = useWatch({ control: form.control, name: ["attachment", "removeAttachment"] });

  // Picking a record reloads the workspace, whose defaults (e.g. the scope) follow the record: take them where untouched.
  const recordRef = w.record?.reference ?? "";
  useEffect(() => {
    if (request) return;
    for (const f of fields) if (f.default && !form.getFieldState(`text.${f.key}`).isDirty) form.setValue(`text.${f.key}`, f.default);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the record changes
  }, [recordRef]);

  /** Marks the fields a 400 or a check lists in `missing` (`recordRef`, field keys, `checklist.<key>`). */
  function markMissing(missing: string[]) {
    for (const key of missing) {
      if (key === "recordRef" || key === "record") form.setError("record", { message: "Select the record this request is about." });
      else if (key.startsWith("checklist.")) form.setError(`checklist.${key.slice(10)}`, { message: "Confirm this before sending for review." });
      else {
        const def = fields.find((f) => f.key === key);
        if (def) form.setError(`text.${def.key}`, { message: `Enter ${def.label.toLowerCase()}.` });
      }
    }
  }

  const run = (which: Exclude<Intent, "check">) => {
    intent.current = which;
    setPressed(which);
    return form.handleSubmit(async (v) => {
      onChecked(null);
      const body = bodyOf(v, valuesOf(w, request), request);
      try {
        const r = await save.mutateAsync({ screen, reference: request?.reference, body: request ? body : { action: w.action.key, ...body }, submit: which === "submit" });
        form.reset(valuesOf(w, r.data.request));
        onSaved(r.data.request);
      } catch (e) {
        const missing = e instanceof ApiError && e.data && typeof e.data === "object" ? (e.data as { missing?: unknown }).missing : undefined;
        if (Array.isArray(missing)) markMissing(missing.map(String));
        form.setError("root", { message: (e as Error).message });
      }
    })();
  };

  // The check validates on the server, so it sends the form as it is, without the local rules.
  async function runCheck() {
    intent.current = "check";
    setPressed("check");
    form.clearErrors();
    const v = form.getValues();
    try {
      const c = await check.mutateAsync({ screen, body: { action: w.action.key, ...bodyOf(v, valuesOf(w, null, ""), null) } });
      onChecked(c);
      markMissing(c.missing);
    } catch (e) {
      form.setError("root", { message: (e as Error).message });
    }
  }

  async function onDiscard() {
    if (!request) return;
    try {
      await discard.mutateAsync({ screen, reference: request.reference });
      onDiscarded();
    } catch {
      // Toasted by the mutation.
    }
  }

  const recordLabel = `${recordField?.label || "Record"}${w.action.needsRecord ? "" : " (optional)"}`;

  return (
    <form onSubmit={(e) => (e.preventDefault(), run("draft"))} noValidate aria-busy={busy} className="grid gap-0">
      <fieldset disabled={busy || readOnly} className="contents">
        {/* The action the sheet was opened for; fixed for every request made here. */}
        <Field className="form-field">
          <FieldLabel htmlFor="ws-action" className="font-normal">
            Action
          </FieldLabel>
          <Input id="ws-action" value={w.action.label || w.action.key} readOnly />
        </Field>
        <Field className="form-field" data-invalid={!!errors.record}>
          <FieldLabel htmlFor="ws-record" className="font-normal">
            {recordLabel}
          </FieldLabel>
          <Controller
            control={form.control}
            name="record"
            render={({ field }) => (
              <RecordFinder
                locked={lockRecord}
                id="ws-record"
                screen={screen}
                workspace={w}
                value={field.value}
                onChange={(ref) => {
                  field.onChange(ref);
                  form.clearErrors("record");
                  onRecord(ref);
                }}
                disabled={busy || readOnly}
                invalid={!!errors.record}
              />
            )}
          />
          <FieldError className="form-error" errors={[errors.record]} />
        </Field>
        {context && <div className="mb-4">{context}</div>}

        <h3 className="mt-1 mb-3 text-[15px] font-bold">{w.action.label ? `${w.action.label} request` : w.form.title || "Request"}</h3>
        {fields.map((f) => (
          <InputField key={f.key} def={f} form={form} disabled={busy || readOnly} locked={!!f.default} />
        ))}

        <Field className="form-field">
          <FieldLabel className="font-normal">{w.form.fields.find((f) => f.type === "checklist")?.label || "Review checklist"}</FieldLabel>
          {checklist.map((c) => {
            const err = errors.checklist?.[c.key];
            return (
              <div key={c.key}>
                <Controller
                  control={form.control}
                  name={`checklist.${c.key}`}
                  render={({ field }) => (
                    <label className="flex items-start gap-2 text-[14px] text-[#15273f]">
                      <Checkbox className="mt-0.5" checked={!!field.value} onCheckedChange={(v) => field.onChange(v === true)} aria-invalid={!!err} disabled={busy || readOnly} />
                      <span>{c.label}</span>
                    </label>
                  )}
                />
                <FieldError className="form-error mt-1 mb-0" errors={[err]} />
              </div>
            );
          })}
        </Field>

        <AttachmentField
          rules={fileRules(w)}
          saved={request?.attachment ? { name: request.attachment.name, mime: request.attachment.mime, size: request.attachment.sizeKb ? request.attachment.sizeKb * 1024 : undefined } : null}
          onDownload={request?.attachment ? async () => saveBlob(await endpoints.workspaceAttachment(screen, request.reference), request.attachment!.name) : undefined}
          picked={picked}
          removed={removed}
          onPick={(a) => form.setValue("attachment", a, { shouldDirty: true })}
          onRemoveSaved={(r) => form.setValue("removeAttachment", r, { shouldDirty: true })}
          disabled={busy || readOnly}
        />

        {errors.root?.message && (
          <p className="form-error" role="alert">
            {errors.root.message}
          </p>
        )}
        {readOnly && <p className="muted mx-0">Your role can view requests but not save or send them.</p>}

        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => run("submit")} disabled={busy || readOnly}>
            {isSubmitting && pressed === "submit" && <Spinner />}
            Review request
          </Button>
          <Button type="submit" variant="outline" disabled={busy || readOnly}>
            {isSubmitting && pressed === "draft" && <Spinner />}
            Save draft
          </Button>
          <Button type="button" variant="outline" onClick={runCheck} disabled={busy || readOnly}>
            {check.isPending && <Spinner />}
            Run local scenario check
          </Button>
          {request && (
            <Button type="button" variant="ghost" className="text-[#c52b3b]" onClick={onDiscard} disabled={busy || readOnly}>
              {discard.isPending && <Spinner />}
              Discard draft
            </Button>
          )}
        </div>
      </fieldset>
    </form>
  );
}

/**
 * One of the server's plain fields, drawn by its type (date, select, textarea or text). A field the server
 * fills in (`default`, e.g. the scope from the record) is `locked`: shown read-only, still saved and sent.
 */
function InputField({ def: f, form, disabled, locked }: { def: WsField; form: UseFormReturn<WsValues>; disabled: boolean; locked: boolean }) {
  const id = `ws-${f.key}`;
  const name = `text.${f.key}` as const;
  const err = form.formState.errors.text?.[f.key];
  let control: React.ReactNode;

  if (f.type === "select" || f.options.length)
    control = (
      <Controller
        control={form.control}
        name={name}
        render={({ field }) => (
          <Select value={field.value || undefined} onValueChange={field.onChange} disabled={disabled || locked}>
            <SelectTrigger id={id} aria-invalid={!!err}>
              <SelectValue placeholder={f.placeholder || "Choose…"} />
            </SelectTrigger>
            <SelectContent>
              {f.options.map((o) => (
                <SelectItem key={o} value={o}>
                  {o}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
    );
  else if (f.type === "date") {
    const { min, max } = dateBounds(f);
    control = <Input id={id} type="date" min={min} max={max} readOnly={locked} aria-invalid={!!err} {...form.register(name)} />;
  } else if (f.type === "textarea")
    control = <Textarea id={id} placeholder={f.placeholder} maxLength={f.maxLength} readOnly={locked} aria-invalid={!!err} {...form.register(name)} />;
  else control = <Input id={id} placeholder={f.placeholder} maxLength={f.maxLength} readOnly={locked} aria-invalid={!!err} {...form.register(name)} />;

  return (
    <Field className="form-field" data-invalid={!!err}>
      <FieldLabel htmlFor={id} className="font-normal">
        {f.label}
        {f.required ? "" : " (optional)"}
      </FieldLabel>
      {control}
      {locked && <FieldDescription>Filled in automatically.</FieldDescription>}
      <FieldError className="form-error" errors={[err]} />
    </Field>
  );
}
