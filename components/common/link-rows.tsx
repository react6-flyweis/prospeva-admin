"use client";

import { ChevronRight } from "lucide-react";
import { Item, ItemActions, ItemContent, ItemTitle } from "@/components/ui/item";
import { Panel } from "./display";

export type LinkRow = { key: string; label: string; onClick: () => void; disabled?: boolean };

/** A panel of full-width rows with a chevron, each opening something else (v13's "Connected controls"). */
export function LinkRows({ title, rows }: { title: React.ReactNode; rows: LinkRow[] }) {
  return (
    <Panel title={title}>
      <div>
        {rows.map((r) => (
          <Item
            key={r.key}
            asChild
            className="w-full rounded-none border-0 border-b border-border px-[15px] py-[15px] last:border-b-0 hover:bg-muted/50"
          >
            <button type="button" className="text-left" disabled={r.disabled} onClick={r.onClick}>
              <ItemContent className="min-w-0">
                <ItemTitle className="text-[14px] font-normal">{r.label}</ItemTitle>
              </ItemContent>
              <ItemActions>
                <ChevronRight className="size-5 text-foreground" aria-hidden="true" />
              </ItemActions>
            </button>
          </Item>
        ))}
      </div>
    </Panel>
  );
}
