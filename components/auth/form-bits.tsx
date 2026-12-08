"use client";

import { Controller, type Control, type FieldError as RhfFieldError, type FieldValues, type Path, type UseFormRegisterReturn } from "react-hook-form";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

/** A labelled text input or textarea on the signed-out forms. */
export function TextField({
  id,
  label,
  error,
  help,
  multiline,
  ...input
}: {
  id: string;
  label: string;
  error?: RhfFieldError;
  help?: React.ReactNode;
  multiline?: boolean;
  type?: string;
  autoComplete?: string;
  autoFocus?: boolean;
} & UseFormRegisterReturn) {
  return (
    <Field className="form-field" data-invalid={!!error}>
      <FieldLabel htmlFor={id} className="font-normal">
        {label}
      </FieldLabel>
      {multiline ? <Textarea id={id} rows={3} aria-invalid={!!error} {...input} /> : <Input id={id} aria-invalid={!!error} {...input} />}
      {help && <FieldDescription>{help}</FieldDescription>}
      <FieldError className="form-error" errors={[error]} />
    </Field>
  );
}

/** Team picker from the landing page's `teams`; a text box when the list didn't load. */
export function TeamField<T extends FieldValues>({
  id,
  control,
  name,
  teams,
  error,
  label = "Team",
  placeholder = "Pick your team",
}: {
  id: string;
  control: Control<T>;
  name: Path<T>;
  teams: string[];
  error?: RhfFieldError;
  label?: string;
  placeholder?: string;
}) {
  return (
    <Field className="form-field" data-invalid={!!error}>
      <FieldLabel htmlFor={id} className="font-normal">
        {label}
      </FieldLabel>
      <Controller
        control={control}
        name={name}
        render={({ field }) =>
          teams.length ? (
            <Select value={field.value || undefined} onValueChange={field.onChange}>
              <SelectTrigger id={id} className="w-full" aria-invalid={!!error} onBlur={field.onBlur}>
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
              <SelectContent>
                {teams.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input id={id} aria-invalid={!!error} value={field.value ?? ""} onChange={field.onChange} onBlur={field.onBlur} />
          )
        }
      />
      <FieldError className="form-error" errors={[error]} />
    </Field>
  );
}

/** The server's error under a form. */
export function FormAlert({ error }: { error?: Error | null }) {
  if (!error) return null;
  return (
    <p className="form-error" role="alert">
      {error.message}
    </p>
  );
}
