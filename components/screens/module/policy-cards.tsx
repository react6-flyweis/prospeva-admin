"use client";

import { ShieldCheck } from "lucide-react";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Panel } from "@/components/common/display";

export type Policy = { key: string; title: string; label: string };

/** Approval policies (Approvals screen): who must sign off on each kind of change. */
export function PolicyCards({ title, policies }: { title: string; policies: Policy[] }) {
  return (
    <Panel title={title}>
      <div className="policy-grid" role="list">
        {policies.map((p) => (
          <Item key={p.key} role="listitem" className="flex-nowrap rounded-none">
            <ItemMedia aria-hidden="true">
              <ShieldCheck />
            </ItemMedia>
            <ItemContent className="gap-0">
              <ItemTitle className="block text-[13px] font-bold">{p.title}</ItemTitle>
              {p.label && <ItemDescription className="text-[11px] text-[#728096]">{p.label}</ItemDescription>}
            </ItemContent>
          </Item>
        ))}
      </div>
    </Panel>
  );
}
