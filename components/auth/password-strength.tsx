"use client";

import { Check, X } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { PASSWORD_RULES } from "@/lib/forms";
import { cn } from "@/lib/utils";

const LEVELS = [
  { label: "Too weak", color: "[&_[data-slot=progress-indicator]]:bg-[#c52b3b]", text: "text-[#c52b3b]" },
  { label: "Weak", color: "[&_[data-slot=progress-indicator]]:bg-[#dc8a00]", text: "text-[#9a6100]" },
  { label: "Fair", color: "[&_[data-slot=progress-indicator]]:bg-[#dc8a00]", text: "text-[#9a6100]" },
  { label: "Strong", color: "[&_[data-slot=progress-indicator]]:bg-[#12a75d]", text: "text-[#087a46]" },
];

/**
 * Live strength of a new password against the server's policy: a bar, a word, and each rule ticked as it is met.
 * "Strong" means every rule passes; extra length beyond the minimum fills the last part of the bar.
 */
export function PasswordStrength({ value, className }: { value: string; className?: string }) {
  const met = PASSWORD_RULES.filter((r) => r.test(value)).length;
  const all = met === PASSWORD_RULES.length;
  const level = !value ? null : all ? LEVELS[3] : met >= 4 ? LEVELS[2] : met >= 2 ? LEVELS[1] : LEVELS[0];
  // Up to 85% for the rules; the rest for length past 12 (16+ fills it).
  const pct = !value ? 0 : Math.round((met / PASSWORD_RULES.length) * 85 + (all ? Math.min(value.length - 12, 4) * 3.75 : 0));

  return (
    <div className={cn("grid gap-2", className)}>
      <div className="flex items-center gap-3">
        <Progress value={pct} className={cn("h-1.5 flex-1 bg-[#e3e9f2]", level?.color)} aria-label="Password strength" />
        <span className={cn("w-16 text-right text-xs font-semibold", level?.text ?? "text-muted-foreground")} aria-live="polite">{level?.label ?? "—"}</span>
      </div>
      <ul className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-1 p-0 text-xs max-[420px]:grid-cols-1">
        {PASSWORD_RULES.map((r) => {
          const ok = r.test(value);
          return (
            <li key={r.label} className={cn("flex items-center gap-1.5", ok ? "text-[#087a46]" : "text-muted-foreground")}>
              {ok ? <Check className="size-3.5" aria-hidden="true" /> : <X className="size-3.5" aria-hidden="true" />}
              <span>
                {r.label}
                <span className="sr-only">{ok ? " (done)" : " (missing)"}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
