"use client";

import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ToolPanel } from "@/components/common/tool-panel";
import { Pill } from "@/components/common/display";
import { TextSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { BlockView } from "@/components/shell/record-block-view";
import { endpoints } from "@/lib/api/endpoints";
import { useApiRead, useMe } from "@/lib/api/queries";
import { failedDelivery } from "@/lib/api/schemas";
import { humanize } from "@/lib/modules";
import { DetailRow } from "../details/detail-row";

const SLUG = "roles-access";

const CHANNELS = {
  mail: { title: "Email delivery", test: "Send test email", toLabel: "Email address", toType: "email" as const, status: endpoints.mailStatus, send: endpoints.mailTest },
  sms: { title: "SMS delivery", test: "Send test SMS", toLabel: "Phone number", toType: "text" as const, status: endpoints.smsStatus, send: endpoints.smsTest },
};

/** Email and SMS sender setup, with a test send (admin only; invitations depend on email). */
export function DeliveryChannels() {
  const me = useMe();
  if (!me.data?.permissions.includes("admin")) return null;
  return (
    <div className="grid gap-3.5 min-[900px]:grid-cols-2">
      <Channel channel="mail" />
      <Channel channel="sms" />
    </div>
  );
}

/** A status value as text; null for nested objects. */
function show(v: unknown): string | null {
  if (v == null) return "";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (Array.isArray(v)) return v.every((x) => typeof x !== "object") ? v.join(", ") : null;
  return typeof v === "object" ? null : String(v);
}

type TestResult = { message: string; data: unknown };

function Channel({ channel }: { channel: keyof typeof CHANNELS }) {
  const c = CHANNELS[channel];
  const status = useApiRead(SLUG, [`${channel}-status`], c.status);
  const s = status.data;
  const warning = typeof s?.warning === "string" ? s.warning : "";
  // Plain values and lists of them (allowedCountries); nested objects are skipped.
  const rows = Object.entries(s ?? {}).flatMap(([k, v]) => (k === "warning" ? [] : [[k, show(v)] as const])).filter(([, v]) => v !== null);

  return (
    <ToolPanel<TestResult>
      title={c.title}
      buttonLabel={c.test}
      dialogDescription="Sends one real message, so you can confirm it arrives."
      fields={[{ key: "to", label: c.toLabel, type: c.toType, required: true }]}
      run={async (b) => {
        const r = await c.send(String(b.to));
        return { message: r.message, data: r.data };
      }}
      render={(r) => <TestOutcome result={r} />}
      intro={
        <div className="grid gap-2 p-[15px]">
          {status.error && <ErrorState message={status.error.message} onRetry={() => status.refetch()} />}
          {status.isPending && <TextSkeleton className="h-24 w-full" />}
          {warning && (
            <Alert className="border-[#f1d39a] bg-[#fff8e8] text-[#7a4b00]">
              <AlertTriangle aria-hidden="true" />
              <AlertDescription className="text-[#7a4b00]">{warning}</AlertDescription>
            </Alert>
          )}
          {rows.length > 0 && (
            <dl className="m-0">
              {rows.map(([k, v]) => (
                <DetailRow key={k} label={humanize(k)} value={v} />
              ))}
            </dl>
          )}
        </div>
      }
    />
  );
}

/** The test's answer: a clear failure line when the message did not go out, then whatever the server sent. */
function TestOutcome({ result }: { result: TestResult }) {
  const failed = failedDelivery(result.data);
  return (
    <div className="grid gap-2">
      {failed ? (
        <Pill tone="red">Not sent{failed.reason ? `: ${failed.reason}` : ""}</Pill>
      ) : (
        result.message && <p className="m-0 text-[13px] font-semibold">{result.message}</p>
      )}
      <BlockView value={result.data} />
    </div>
  );
}
