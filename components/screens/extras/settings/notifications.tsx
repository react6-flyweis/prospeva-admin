"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Panel, Pill } from "@/components/common/display";
import { SimpleTable } from "@/components/common/simple-table";
import { RecordsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { endpoints } from "@/lib/api/endpoints";
import type { NotificationSettings } from "@/lib/api/schemas";
import { useApiRead, useApiWrite } from "@/lib/api/queries";
import { personalNotificationsSchema, type PersonalNotificationsValues } from "@/lib/forms";

const SLUG = "settings";
const CHANNELS = [
  { key: "inApp", label: "In-app" },
  { key: "email", label: "Email" },
  { key: "sms", label: "SMS" },
] as const;

/** Organization alert channels (read here; they change through approval) and the signed-in staff's own choices. */
export function NotificationsPanel() {
  const res = useApiRead(SLUG, ["notification-settings"], endpoints.notificationSettings);
  const d = res.data;
  return (
    <Panel title="Notifications">
      {res.error && !d && <ErrorState message={res.error.message} onRetry={() => res.refetch()} />}
      {!d && !res.error && <RecordsSkeleton rows={3} label="Loading notification settings…" />}
      {d && (
        <div className="grid gap-3.5">
          <SimpleTable
            label="Organization channels"
            rows={d.organization.channels}
            rowKey={(c) => c.key}
            columns={[
              { key: "label", label: "Channel" },
              { key: "recipients", label: "Recipients", render: (c) => (c.recipients.includes("*") ? "All staff" : c.recipients.join(", ") || "—") },
              { key: "enabled", label: "State", render: (c) => <Pill tone={c.enabled ? "green" : "amber"}>{c.enabled ? "On" : "Off"}</Pill> },
            ]}
          />
          <SimpleTable
            label="Organization alerts"
            rows={d.organization.events}
            rowKey={(e) => e.key}
            columns={[
              { key: "label", label: "Alert" },
              { key: "channels", label: "Sent by", render: (e) => e.channels.map((c) => d.organization.channels.find((x) => x.key === c)?.label ?? c).join(", ") },
            ]}
          />
          <PersonalForm settings={d} />
          {d.note && <p className="muted m-0 px-[15px] pb-[15px]">{d.note}</p>}
        </div>
      )}
    </Panel>
  );
}

function PersonalForm({ settings }: { settings: NotificationSettings }) {
  const save = useApiWrite(SLUG);
  const form = useForm<PersonalNotificationsValues>({ resolver: zodResolver(personalNotificationsSchema), defaultValues: settings.personal });
  const { isSubmitting, isDirty } = form.formState;
  // Show the saved values again after the screen refreshes.
  useEffect(() => form.reset(settings.personal), [settings.personal, form]);

  const onSubmit = form.handleSubmit(async (v) => {
    await save.mutateAsync(() => endpoints.savePersonalNotifications(v)).catch(() => undefined);
  });

  const row = (name: `events.${string}` | "inApp" | "email" | "sms", label: string) => (
    <Controller
      key={name}
      control={form.control}
      name={name}
      render={({ field }) => (
        <label className="flex items-center justify-between gap-3 text-[14px]">
          <span>{label}</span>
          <Switch checked={field.value === true} onCheckedChange={field.onChange} aria-label={label} />
        </label>
      )}
    />
  );

  return (
    <form onSubmit={onSubmit} className="grid gap-3 px-[15px]" aria-busy={isSubmitting}>
      <h3 className="m-0 text-[13px] font-bold text-[#445971]">My alerts</h3>
      <fieldset disabled={isSubmitting} className="grid gap-2.5 sm:grid-cols-2">
        {CHANNELS.map((c) => row(c.key, `Send me ${c.label.toLowerCase()} alerts`))}
        {settings.organization.events.map((e) => row(`events.${e.key}`, e.label))}
      </fieldset>
      <div>
        <Button type="submit" disabled={isSubmitting || !isDirty}>
          {isSubmitting && <Spinner />}
          Save my alerts
        </Button>
      </div>
    </form>
  );
}
