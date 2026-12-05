"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Status, initials } from "@/components/common/display";
import { CardsSkeleton } from "@/components/common/skeletons";
import { EmptyState, ErrorState } from "@/components/common/states";
import type { TableColumn } from "@/lib/api/schemas";
import { useModuleRecords } from "@/lib/api/queries";
import { useUI } from "@/lib/stores/ui";
import { cardFields } from "./record-cards";

/** The whole queue loads at once (a card screen), so the status filter works on every case. */
const LIMIT = 100;
const ALL = "all";

/** Onboarding & KYC as v13's review queue: a status filter and a card per case with its actions. */
export function KycQueue({ module, columns }: { module: string; columns?: TableColumn[] }) {
  const res = useModuleRecords(module, { limit: LIMIT });
  const openRecord = useUI((s) => s.openRecord);
  const [status, setStatus] = useState(ALL);
  if (res.error && !res.data) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!res.data) return <CardsSkeleton label="Loading cases…" />;

  const cases = res.data.docs;
  const statuses = [...new Set(cases.map((c) => c.status).filter((s): s is string => !!s))];
  const shown = status === ALL ? cases : cases.filter((c) => c.status === status);

  return (
    <section className="mb-3.5 grid gap-3.5" aria-label="Review queue">
      <div className="flex items-end justify-between gap-4 max-[620px]:flex-col max-[620px]:items-stretch">
        <div>
          <p className="m-0 text-[11px] font-extrabold tracking-[.13em] text-[#0b5bcc] uppercase">Review queue</p>
          <h2 className="mt-1 mb-0 text-[20px] font-bold">
            {shown.length} {shown.length === 1 ? "case" : "cases"}
          </h2>
        </div>
        {statuses.length > 1 && (
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[180px] max-[620px]:w-full" aria-label="Filter cases by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All statuses</SelectItem>
              {statuses.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
      {!shown.length ? (
        <EmptyState description={cases.length ? "No cases with this status." : "No cases in the queue."} />
      ) : (
        <div className="grid grid-cols-2 gap-3.5 max-[900px]:grid-cols-1">
          {shown.map((c) => (
            <article key={c.id} className="rounded-xl border border-border bg-white p-4">
              <header className="grid grid-cols-[42px_1fr_auto] items-center gap-[11px] max-[620px]:grid-cols-[38px_1fr]">
                <span
                  aria-hidden="true"
                  className="grid size-[42px] place-items-center rounded-[10px] bg-[#e8f2ff] text-[13px] font-extrabold text-[#0955c8] max-[620px]:size-[38px]"
                >
                  {initials(c.title || c.reference)}
                </span>
                <div className="min-w-0">
                  <h3 className="m-0 truncate text-[15px] font-bold">{c.title || c.reference}</h3>
                  <p className="mt-0.5 mb-0 text-[12px] text-[#68768c]">{c.reference}</p>
                </div>
                {c.status && (
                  <div className="max-[620px]:col-start-2">
                    <Status value={c.status} />
                  </div>
                )}
              </header>
              <dl className="my-3.5">
                {cardFields(c, columns).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-t border-border py-[9px] text-[12px]">
                    <dt className="text-[#728096]">{k}</dt>
                    <dd className="m-0 text-right font-bold [overflow-wrap:anywhere]">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-wrap justify-end gap-[7px] max-[620px]:[&>*]:flex-1">
                <Button variant="ghost" size="sm" onClick={() => openRecord(c)}>
                  Details
                </Button>
                {c.actions.map((a, i) => (
                  <Button key={a.key} size="sm" variant={i === 0 ? "default" : "outline"} onClick={() => openRecord(c, a.key)}>
                    {a.label}
                  </Button>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
