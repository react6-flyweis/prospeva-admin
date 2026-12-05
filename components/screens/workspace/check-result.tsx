"use client";

import { CircleCheck, CircleX } from "lucide-react";
import type { WsCheck } from "@/lib/api/schemas";

/** The result of "Run local scenario check": each check passed or not. Nothing was saved or sent. */
export function CheckResult({ check }: { check: WsCheck }) {
  return (
    <section
      aria-label="Scenario check"
      role="status"
      className={`grid gap-2 rounded-md border px-3 py-2.5 ${check.ready ? "border-[#a8d8b8] bg-[#eaf7ef]" : "border-[#e4c67b] bg-[#fff8e8]"}`}
    >
      <h3 className="m-0 text-[14px] font-bold">{check.ready ? "Ready for review" : "Not ready for review yet"}</h3>
      <ul className="m-0 grid list-none gap-1.5 p-0">
        {check.checks.map((c) => (
          <li key={c.key || c.label} className="flex items-start gap-2 text-[13px]">
            {c.passed ? (
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-[#087c46]" aria-label="Passed" />
            ) : (
              <CircleX className="mt-0.5 size-4 shrink-0 text-[#c52b3b]" aria-label="Not passed" />
            )}
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <b>{c.label}</b>
              {c.detail ? ` · ${c.detail}` : ""}
            </span>
          </li>
        ))}
      </ul>
      {check.note && <p className="m-0 text-[12px] text-[#536580]">{check.note}</p>}
    </section>
  );
}
