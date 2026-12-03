"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useChangePassword } from "@/lib/api/queries";
import { changePasswordSchema, type ChangePasswordValues } from "@/lib/forms";

/** PUT /auth/changePassword. Not available in the demo workspace (the server answers 403). */
export function ChangePasswordForm({ disabled }: { disabled?: boolean }) {
  const change = useChangePassword();
  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await change.mutateAsync({ currentPassword: v.currentPassword, newPassword: v.newPassword });
      form.reset();
    } catch (e) {
      form.setError("root", { message: (e as Error).message });
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting || disabled} className="contents">
        <Field className="form-field" data-invalid={!!errors.currentPassword}>
          <FieldLabel htmlFor="pw-current" className="font-normal">
            Current password
          </FieldLabel>
          <Input id="pw-current" type="password" autoComplete="current-password" aria-invalid={!!errors.currentPassword} {...form.register("currentPassword")} />
          <FieldError className="form-error" errors={[errors.currentPassword]} />
        </Field>
        <Field className="form-field" data-invalid={!!errors.newPassword}>
          <FieldLabel htmlFor="pw-new" className="font-normal">
            New password
          </FieldLabel>
          <Input id="pw-new" type="password" autoComplete="new-password" aria-invalid={!!errors.newPassword} {...form.register("newPassword")} />
          <FieldDescription>At least 12 characters, with upper- and lower-case letters, a number and a symbol.</FieldDescription>
          <FieldError className="form-error" errors={[errors.newPassword]} />
        </Field>
        <Field className="form-field" data-invalid={!!errors.confirmPassword}>
          <FieldLabel htmlFor="pw-confirm" className="font-normal">
            Repeat the new password
          </FieldLabel>
          <Input id="pw-confirm" type="password" autoComplete="new-password" aria-invalid={!!errors.confirmPassword} {...form.register("confirmPassword")} />
          <FieldError className="form-error" errors={[errors.confirmPassword]} />
        </Field>
        {errors.root?.message && (
          <p className="form-error" role="alert">
            {errors.root.message}
          </p>
        )}
        {disabled && <p className="muted mx-0">Passwords can&apos;t be changed in the demo workspace.</p>}
        <Button type="submit">
          {isSubmitting && <Spinner />}
          Change password
        </Button>
      </fieldset>
    </form>
  );
}
