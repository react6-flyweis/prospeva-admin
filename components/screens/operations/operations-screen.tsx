"use client";

import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Panel } from "@/components/common/display";
import { CardsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { useOpsHub } from "@/lib/api/queries";
import { pageByKey } from "@/lib/modules";
import { useGo } from "@/lib/navigation";
import { CaseQueue } from "./case-queue";

/** "/applications" → the app's page for it, if this panel has one. */
const pageFor = (path: string) => pageByKey(path.replace(/^\/+/, "").split("/")[0] ?? "");

/**
 * Operations Center: counters for every review queue (each opening its screen), then one case queue across
 * applications, KYC, staff access and restrictions.
 */
export function OperationsScreen() {
  const hub = useOpsHub();
  const go = useGo();
  const h = hub.data;

  return (
    <div className="grid gap-4">
      {hub.error && <ErrorState message={hub.error.message} onRetry={() => hub.refetch()} />}
      {!h && !hub.error && <CardsSkeleton count={4} label="Loading queues…" />}
      {h && h.cards.length > 0 && (
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-4" aria-label="Review queues">
          {h.cards.map((c) => {
            const page = pageFor(c.path);
            const body = (
              <>
                <span className="text-[13px] text-[#536580]">{c.title}</span>
                <strong className="text-[24px] leading-tight text-[#14233c]">{c.count}</strong>
                {c.detail && <span className="text-[12px] text-[#536580]">{c.detail}</span>}
              </>
            );
            return (
              <li key={c.key}>
                <Card className="h-full gap-1 px-4 py-3">
                  {page ? (
                    <Button
                      variant="ghost"
                      className="-mx-2 -my-1 grid h-auto justify-items-start gap-1 px-2 py-1 text-left font-normal whitespace-normal"
                      onClick={() => go(page.key)}
                      aria-label={`${c.title}: ${c.count}. Open ${page.name}`}
                    >
                      {body}
                      <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0b4599]">
                        Open {page.name} <ChevronRight className="size-3.5" aria-hidden="true" />
                      </span>
                    </Button>
                  ) : (
                    <div className="grid gap-1">{body}</div>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      <CaseQueue />
      {h && h.links.some((l) => pageFor(l.path)) && (
        <Panel title="Related screens">
          <ul className="m-0 grid list-none gap-1 p-[15px]">
            {h.links.map((l) => {
              const page = pageFor(l.path);
              return page ? (
                <li key={l.path}>
                  <Button variant="link" className="h-auto p-0 text-[14px]" onClick={() => go(page.key)}>
                    {l.label}
                  </Button>
                </li>
              ) : null;
            })}
          </ul>
        </Panel>
      )}
    </div>
  );
}
