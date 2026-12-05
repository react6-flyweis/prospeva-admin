"use client";

/** A request's steps (Complete details → Review request → Saved for independent review); `current` is 1-based. */
export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="m-0 grid list-none gap-2 p-0 sm:grid-flow-col sm:auto-cols-fr" aria-label="Request steps">
      {steps.map((s, i) => {
        const n = i + 1;
        const state = n < current ? "done" : n === current ? "current" : "todo";
        return (
          <li
            key={s}
            aria-current={state === "current" ? "step" : undefined}
            className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-[12px] ${
              state === "current" ? "border-[#6ea0e4] bg-[#edf4ff] text-[#0b4599]" : state === "done" ? "border-[#a8d8b8] bg-[#eaf7ef] text-[#087c46]" : "text-[#67758b]"
            }`}
          >
            <span className="grid size-5 shrink-0 place-items-center rounded-full border text-[11px] font-bold">{n}</span>
            <span>{s}</span>
          </li>
        );
      })}
    </ol>
  );
}
