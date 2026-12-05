"use client";

import { Button } from "@/components/ui/button";
import { useGo } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { useOnline } from "@/lib/use-online";

/** Browser online/offline status in the top bar; opens Connectivity Operations. */
export function ConnectionChip() {
  const online = useOnline();
  const go = useGo();
  return (
    <Button
      variant="outline"
      className={cn(
        "h-auto gap-1.5 rounded-full px-[11px] py-2 text-[11px] font-extrabold whitespace-nowrap max-[620px]:p-[9px] max-[620px]:text-[0px]",
        online
          ? "border-[#b9dfca] bg-[#effaf4] text-[#087a46] hover:bg-[#e2f5ea] hover:text-[#087a46]"
          : "border-[#efd093] bg-[#fff6e5] text-[#9a6100] hover:bg-[#fdefd2] hover:text-[#9a6100]",
      )}
      onClick={() => go("connectivity-operations")}
      aria-label={`Browser ${online ? "online" : "offline"}. Open Connectivity Operations.`}
    >
      <span aria-hidden="true" className={cn("size-[7px] rounded-full max-[620px]:size-[9px]", online ? "bg-[#12a75d]" : "bg-[#dc8a00]")} />
      {online ? "Browser online" : "Browser offline"}
    </Button>
  );
}
