"use client";

import { useRef, useState } from "react";
import { Controller, useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api/client";
import { endpoints, type FcRequestBody } from "@/lib/api/endpoints";
import { useFcDiscardRequest, useFcSaveRequest } from "@/lib/api/queries";
import type { FcRequest, FcWorkspace } from "@/lib/api/schemas";
import {
  FC_TEXT_FIELDS,
  attachmentRules,
  checklistDefs,
  fieldDefs,
  reviewDateBounds,
  saveAttachment,
  type FcFieldDef,
} from "@/lib/feature-configure";
import { fcRequestFormSchema, type FcRequestValues } from "@/lib/forms";
import { AttachmentField } from "./attachment-field";
import { RecordLookup } from "./record-lookup";

type Intent = "draft" | "submit";

const valuesOf = (r: FcRequest | null): FcRequestValues => ({
  ...(Object.fromEntries(FC_TEXT_FIELDS.map((k) => [k, r?.[k] ?? ""])) as Record<(typeof FC_TEXT_FIELDS)[number], string>),
  checklist: { recordScopeReviewed: !!r?.checklist?.recordScopeReviewed, reasonDocumented: !!r?.checklist?.reasonDocumented },
  attachment: null,
  removeAttachment: false,
});

/** Only what changed (a new request sends only what is filled in). */
function bodyOf(v: FcRequestValues, saved: FcRequest | null): FcRequestBody {
  const before = valuesOf(saved);
  const body: FcRequestBody = {};
  for (const k of FC_TEXT_FIELDS) if (v[k].trim() !== before[k] && (saved || v[k].trim())) body[k] = v[k].trim();
  const c = v.checklist;
  if (c.recordScopeReviewed !== before.checklist.recordScopeReviewed || c.reasonDocumented !== before.checklist.reasonDocumented) body.checklist = c;
  if (v.attachment) body.attachment = { name: v.attachment.name, mime: v.attachment.mime, contentBase64: v.attachment.contentBase64 };
  else if (v.removeAttachment && saved?.attachment) body.removeAttachment = true;
  return body;
}

type Props = {
  serviceRef: string;
  workspace: FcWorkspace | undefined;
  /** The draft being edited; null for a new request. */
  request: FcRequest | null;
  readOnly: boolean;
  onSaved: (r: FcRequest) => void;
  onDiscarded: () => void;
};

/** Save draft / Review request. Text goes to the server as typed and is always shown escaped. */
export function RequestForm({ serviceRef, workspace, request, readOnly, onSaved, onDiscarded }: Props) {
  const save = useFcSaveRequest();
  const discard = useFcDiscardRequest();
  const fields = fieldDefs(workspace);
  const checklist = checklistDefs(workspace);
  const rules = attachmentRules(workspace);
  const dates = reviewDateBounds();

  // Which button was pressed decides how strictly the form is checked.
  const intent = useRef<Intent>("draft");
  const [pressed, setPressed] = useState<Intent>("draft");
  const resolver: Resolver<FcRequestValues> = (values, ctx, opts) =>
    zodResolver(fcRequestFormSchema(intent.current, fields, { hasSavedAttachment: !!request?.attachment }))(values, ctx, opts);
  const form = useForm<FcRequestValues>({ resolver, defaultValues: valuesOf(request) });
  const { isSubmitting, errors } = form.formState;
  const busy = isSubmitting || discard.isPending;
  const [picked, removed] = useWatch({ control: form.control, name: ["attachment", "removeAttachment"] });

  const run = (which: Intent) => {
    intent.current = which;
    setPressed(which);
    return form.handleSubmit(async (v) => {
      try {
        const r = await save.mutateAsync({ serviceRef, reference: request?.reference, body: bodyOf(v, request), submit: which === "submit" });
        form.reset(valuesOf(r.data));
        onSaved(r.data);
      } catch (e) {
        // 400 on submit lists the missing fields: mark them.
        const missing = e instanceof ApiError && e.data && typeof e.data === "object" ? (e.data as { missing?: unknown }).missing : undefined;
        if (Array.isArray(missing))
          for (const m of missing) {
            const key = String(m);
            const def = fields.find((f) => f.key === key);
            if (def) form.setError(def.key, { message: `Enter ${def.label.toLowerCase()}.` });
            else if (key.startsWith("checklist")) form.setError(`checklist.${key.split(".")[1] ?? "recordScopeReviewed"}` as "checklist.recordScopeReviewed", { message: "Confirm this before sending for review." });
          }
        form.setError("root", { message: (e as Error).message });
      }
    })();
  };

  async function onDiscard() {
    if (!request) return;
    try {
      await discard.mutateAsync(request.reference);
      onDiscarded();
    } catch {
      // Toasted by the mutation.
    }
  }

  return (
    <form onSubmit={(e) => (e.preventDefault(), run("draft"))} noValidate aria-busy={busy}>
      <fieldset disabled={busy || readOnly} className="contents">
        {fields.map((f) => (
          <TextField key={f.key} def={f} form={form} dates={dates} workspace={workspace} disabled={busy || readOnly} />
        ))}

        <Field className="form-field">
          <FieldLabel className="font-normal">Before review</FieldLabel>
          {checklist.map((c) => {
            const err = errors.checklist?.[c.key];
            return (
              <div key={c.key}>
                <Controller
                  control={form.control}
                  name={`checklist.${c.key}`}
                  render={({ field }) => (
                    <label className="flex items-start gap-2 text-[14px] text-[#15273f]">
                      <Checkbox
                        className="mt-0.5"
                        checked={field.value}
                        onCheckedChange={(v) => field.onChange(v === true)}
                        aria-invalid={!!err}
                        disabled={busy || readOnly}
                      />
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
          rules={rules}
          saved={request?.attachment}
          onDownload={request ? async () => saveAttachment(await endpoints.fcAttachment(request.reference)) : undefined}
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
        {readOnly && <p className="muted mx-0">Your role can view requests but not save or submit them.</p>}

        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => run("submit")} disabled={busy || readOnly}>
            {isSubmitting && pressed === "submit" && <Spinner />}
            Review request
          </Button>
          <Button type="submit" variant="outline" disabled={busy || readOnly}>
            {isSubmitting && pressed === "draft" && <Spinner />}
            Save draft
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

type TextFieldProps = {
  def: FcFieldDef;
  form: ReturnType<typeof useForm<FcRequestValues>>;
  dates: { min: string; max: string };
  workspace: FcWorkspace | undefined;
  disabled: boolean;
};

/** One of the seven text fields, drawn by its type (lookup, date, select, textarea or text). */
function TextField({ def: f, form, dates, workspace, disabled }: TextFieldProps) {
  const id = `fc-${f.key}`;
  const err = form.formState.errors[f.key];
  const label = `${f.label}${f.required ? "" : " (optional)"}`;
  let control: React.ReactNode;

  if (f.type === "lookup")
    control = (
      <Controller
        control={form.control}
        name={f.key}
        render={({ field }) => (
          <RecordLookup
            id={id}
            value={field.value}
            onChange={field.onChange}
            placeholder={workspace?.search.placeholder ?? f.placeholder}
            emptyText={workspace?.search.emptyText ?? workspace?.search.empty}
            disabled={disabled}
            invalid={!!err}
          />
        )}
      />
    );
  else if (f.type === "select" || f.options.length)
    control = (
      <Controller
        control={form.control}
        name={f.key}
        render={({ field }) => (
          <Select value={field.value || undefined} onValueChange={field.onChange} disabled={disabled}>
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
  else if (f.type === "date") control = <Input id={id} type="date" min={dates.min} max={dates.max} aria-invalid={!!err} {...form.register(f.key)} />;
  else if (f.type === "textarea")
    control = <Textarea id={id} placeholder={f.placeholder} maxLength={f.maxLength} aria-invalid={!!err} {...form.register(f.key)} />;
  else control = <Input id={id} placeholder={f.placeholder} maxLength={f.maxLength} aria-invalid={!!err} {...form.register(f.key)} />;

  return (
    <Field className="form-field" data-invalid={!!err}>
      <FieldLabel htmlFor={id} className="font-normal">
        {label}
      </FieldLabel>
      {control}
      {f.help && <FieldDescription>{f.help}</FieldDescription>}
      <FieldError className="form-error" errors={[err]} />
    </Field>
  );
}
