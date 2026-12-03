"use client";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { RecordPicker } from "./record-picker";
import { ApiError } from "@/lib/api/client";
import { formatBytes, readAttachment } from "@/lib/feature-configure";
import { dialogBody, dialogFormSchema, type DialogField, type DialogValues } from "@/lib/forms";

type Props = {
  title: string;
  description?: React.ReactNode;
  fields: DialogField[];
  submitLabel: string;
  destructive?: boolean;
  /** Gets the API body (numbers converted, blanks left out). Throw to keep the dialog open; the error shows inline. */
  onSubmit: (body: Record<string, unknown>) => Promise<unknown>;
  onClose: () => void;
};

const defaults = (fields: DialogField[]): DialogValues =>
  Object.fromEntries(fields.map((f) => [f.key, f.defaultValue ?? (f.type === "checkbox" ? false : f.type === "file" ? null : "")]));

const FILE_DEFAULTS = { allowed: ["application/pdf", "text/plain", "text/csv", "image/png", "image/jpeg"], maxBytes: 500 * 1024 };

/** A small form in a dialog, built from field definitions. Used for row actions and "new …" buttons on area screens. */
export function ActionDialog({ title, description, fields, submitLabel, destructive, onSubmit, onClose }: Props) {
  const form = useForm<DialogValues>({ resolver: zodResolver(dialogFormSchema(fields)), defaultValues: defaults(fields) });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (v) => {
    try {
      await onSubmit(dialogBody(fields, v));
      onClose();
    } catch (e) {
      // 400s may list the missing fields.
      const missing = e instanceof ApiError && e.data && typeof e.data === "object" ? (e.data as { missing?: unknown }).missing : undefined;
      if (Array.isArray(missing)) for (const m of missing) if (fields.some((f) => f.key === m)) form.setError(String(m), { message: "Required." });
      form.setError("root", { message: (e as Error).message });
    }
  });

  return (
    <Dialog open onOpenChange={(o) => !o && !isSubmitting && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form onSubmit={submit} noValidate aria-busy={isSubmitting}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          <fieldset disabled={isSubmitting} className="contents">
            {fields.map((f) => (
              <DialogInput key={f.key} field={f} form={form} error={errors[f.key]?.message} />
            ))}
          </fieldset>
          {errors.root?.message && (
            <p className="form-error" role="alert">
              {errors.root.message}
            </p>
          )}
          <DialogFooter className="mt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={isSubmitting}>
              {isSubmitting && <Spinner />}
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DialogInput({ field: f, form, error }: { field: DialogField; form: ReturnType<typeof useForm<DialogValues>>; error?: string }) {
  const id = `dlg-${f.key}`;
  const label = `${f.label}${f.required || f.type === "checkbox" ? "" : " (optional)"}`;
  if (f.type === "checkbox")
    return (
      <Field className="form-field" data-invalid={!!error}>
        <Controller
          control={form.control}
          name={f.key}
          render={({ field }) => (
            <label className="flex items-start gap-2 text-[14px] text-[#15273f]">
              <Checkbox className="mt-0.5" checked={field.value === true} onCheckedChange={(c) => field.onChange(c === true)} aria-invalid={!!error} />
              <span>{f.label}</span>
            </label>
          )}
        />
        {error && <p className="form-error m-0">{error}</p>}
      </Field>
    );

  let control: React.ReactNode;
  const help = f.type === "file" ? (f.help ?? `PDF, text, CSV, PNG or JPEG, up to ${formatBytes({ ...FILE_DEFAULTS, ...f.file }.maxBytes)}.`) : f.help;
  if (f.type === "record" && f.source) {
    const source = f.source;
    control = (
      <Controller
        control={form.control}
        name={f.key}
        render={({ field }) => (
          <RecordPicker id={id} source={source} value={(field.value as string) ?? ""} onChange={field.onChange} invalid={!!error} placeholder={f.placeholder} />
        )}
      />
    );
  } else if (f.type === "file") {
    const rules = { ...FILE_DEFAULTS, ...f.file };
    control = (
      <Controller
        control={form.control}
        name={f.key}
        render={({ field }) => (
          <Input
            id={id}
            type="file"
            accept={rules.allowed.join(",")}
            aria-invalid={!!error}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              form.clearErrors(f.key);
              if (!file) return field.onChange(null);
              try {
                field.onChange(await readAttachment(file, rules));
              } catch (err) {
                e.target.value = "";
                field.onChange(null);
                form.setError(f.key, { message: (err as Error).message });
              }
            }}
          />
        )}
      />
    );
  } else if (f.type === "select")
    control = (
      <Controller
        control={form.control}
        name={f.key}
        render={({ field }) => (
          <Select value={(field.value as string) || undefined} onValueChange={field.onChange}>
            <SelectTrigger id={id} className="w-full" aria-invalid={!!error}>
              <SelectValue placeholder={f.placeholder ?? "Choose…"} />
            </SelectTrigger>
            <SelectContent>
              {(f.options ?? []).map((o) => {
                const opt = typeof o === "string" ? { value: o, label: o } : o;
                return (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        )}
      />
    );
  else if (f.type === "textarea") control = <Textarea id={id} placeholder={f.placeholder} maxLength={f.maxLength} aria-invalid={!!error} {...form.register(f.key)} />;
  else
    control = (
      <Input
        id={id}
        type={f.type === "number" ? "text" : (f.type ?? "text")}
        inputMode={f.type === "number" ? "decimal" : undefined}
        placeholder={f.placeholder}
        maxLength={f.maxLength}
        aria-invalid={!!error}
        {...form.register(f.key)}
      />
    );

  return (
    <Field className="form-field" data-invalid={!!error}>
      <FieldLabel htmlFor={id} className="font-normal">
        {label}
      </FieldLabel>
      {control}
      {help && <FieldDescription>{help}</FieldDescription>}
      <FieldError className="form-error" errors={error ? [{ message: error }] : []} />
    </Field>
  );
}
