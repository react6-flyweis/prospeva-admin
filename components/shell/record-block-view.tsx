"use client";

import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import { Pill } from "@/components/common/display";
import { ResultView, fmt } from "@/components/common/result-view";
import { humanize } from "@/lib/modules";
import { isObj, str, type Obj } from "@/lib/values";

const TITLE_KEYS = ["label", "title", "name"];
const NOTE_KEYS = ["note", "description"];
const HIDDEN = new Set(["_id", "id", "key"]);

/** A yes/no field as a badge: `passed: true` reads "Passed" (green), `false` "Not passed" (red). */
function Flag({ name, on }: { name: string; on: boolean }) {
  const label = humanize(name);
  return <Pill tone={on ? "green" : "red"}>{on ? label : `Not ${label.toLowerCase()}`}</Pill>;
}

/** One item of a list block: its title, other values and note below, yes/no fields as badges on the right. */
function BlockRow({ item }: { item: Obj }) {
  const titleKey = TITLE_KEYS.find((k) => typeof item[k] === "string");
  const noteKey = NOTE_KEYS.find((k) => typeof item[k] === "string" && k !== titleKey);
  const shown = Object.entries(item).filter(([k, v]) => (v === null || typeof v !== "object") && !HIDDEN.has(k) && !k.startsWith("_") && k !== titleKey && k !== noteKey);
  const flags = shown.filter(([, v]) => typeof v === "boolean") as [string, boolean][];
  const values = shown.filter(([, v]) => typeof v !== "boolean");

  return (
    <Item role="listitem" variant="outline" size="sm" className="border-[#dbe3f0] bg-[#f8faff]">
      <ItemContent className="min-w-0">
        <ItemTitle className="font-bold text-[#14233c]">{titleKey ? str(item[titleKey]) : values.map(([, v]) => fmt(v)).join(" · ")}</ItemTitle>
        {titleKey && values.length > 0 && (
          <ItemDescription className="text-[12px] text-[#536580]">{values.map(([k, v]) => `${humanize(k)}: ${fmt(v)}`).join(" · ")}</ItemDescription>
        )}
        {noteKey && <ItemDescription className="text-[12px] text-[#536580] [overflow-wrap:anywhere]">{str(item[noteKey])}</ItemDescription>}
      </ItemContent>
      {flags.length > 0 && (
        <ItemActions className="flex-wrap justify-end">
          {flags.map(([k, v]) => (
            <Flag key={k} name={k} on={v} />
          ))}
        </ItemActions>
      )}
    </Item>
  );
}

/** A detail block (checks, factors, route…) in its own sheet: lists of objects as rows, anything else as label/value rows. */
export function BlockView({ value }: { value: unknown }) {
  if (!Array.isArray(value) || !value.length || !value.every(isObj)) return <ResultView value={value} />;
  return (
    <ItemGroup className="gap-1.5">
      {value.map((item, i) => (
        <BlockRow key={i} item={item} />
      ))}
    </ItemGroup>
  );
}
