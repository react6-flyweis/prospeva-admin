"use client";

import { Pill } from "@/components/common/display";
import { RecordsSkeleton } from "@/components/common/skeletons";
import { ToolPanel } from "@/components/common/tool-panel";
import { endpoints } from "@/lib/api/endpoints";
import type { DisclosureCheck, FeeQuote } from "@/lib/api/schemas";
import { useApiRead } from "@/lib/api/queries";
import { humanize } from "@/lib/modules";
import { DetailRow } from "../details/detail-row";

/** Payment Rails: check a payment screen's disclosure against the standard. */
export function PaymentRailsExtras() {
  const res = useApiRead("payment-rails", ["disclosure-standard"], endpoints.disclosureStandard);
  const fields = res.data?.fields ?? [];
  if (!res.data) return <RecordsSkeleton rows={2} label="Loading disclosure standard…" />;
  return (
    <ToolPanel<DisclosureCheck>
      title="Payer disclosure standard"
      intro={<p className="m-0 px-[15px] pt-[12px] text-[14px]">Every payment screen must show: {fields.map(humanize).join(", ")}.</p>}
      buttonLabel="Check a disclosure"
      dialogDescription="Enter what the channel shows the payer. Leave out what it doesn't show."
      fields={[
        { key: "channel", label: "Channel", required: true, placeholder: "e.g. App, USSD, Agent POS" },
        ...fields.map((f) => ({ key: f, label: humanize(f) })),
      ]}
      run={({ channel, ...disclosure }) => endpoints.checkDisclosure({ channel: String(channel), disclosure: disclosure as Record<string, string> })}
      render={(r) => (
        <div className="grid gap-1.5 text-[14px]">
          <span>
            <Pill tone={r.compliant ? "green" : "red"}>{r.compliant ? "Complete" : "Incomplete"}</Pill> {r.channel}
          </span>
          {r.missing.length > 0 && <span>Missing: {r.missing.map(humanize).join(", ")}. Raise an exception for this channel.</span>}
          {r.conflicts.length > 0 && <span>Conflicts: {r.conflicts.map((c) => (typeof c === "string" ? c : JSON.stringify(c))).join("; ")}</span>}
        </div>
      )}
    />
  );
}

/** Fees & FX: quote what a payer pays and the recipient gets for a fee line. */
export function FeesFxExtras() {
  const fees = useApiRead("fees-fx", ["fee-lines"], () => endpoints.records("fees-fx", { limit: 100 }));
  const options = (fees.data?.docs ?? []).map((f) => ({ value: f.reference, label: `${f.title} · ${String(f.cells.railMethod ?? f.reference)}` }));
  return (
    <ToolPanel<FeeQuote>
      title="Fee and FX quote"
      buttonLabel="Get a quote"
      dialogDescription="Shows the itemized disclosure a payer would see. Nothing is charged or saved."
      fields={[
        { key: "feeRef", label: "Fee line", type: "select", required: true, options },
        { key: "amount", label: "Amount", type: "number", required: true },
        { key: "currency", label: "Currency", type: "select", required: true, options: ["USD", "LRD"], defaultValue: "USD" },
        { key: "targetCurrency", label: "Recipient currency", placeholder: "e.g. GHS (leave blank for no conversion)", maxLength: 3 },
      ]}
      run={(b) =>
        endpoints.feeQuote({
          feeRef: String(b.feeRef),
          amount: Number(b.amount),
          currency: String(b.currency),
          targetCurrency: b.targetCurrency ? String(b.targetCurrency).toUpperCase() : undefined,
        })
      }
      render={(q) => (
        <dl className="m-0">
          <DetailRow label="Service" value={`${q.service} · ${q.rail}`} />
          {Object.entries(q.disclosure).map(([k, v]) => (
            <DetailRow key={k} label={humanize(k)} value={String(v)} />
          ))}
        </dl>
      )}
    />
  );
}
