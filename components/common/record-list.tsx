"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import type { ControlRecord } from "@/lib/api/schemas";
import { useModuleRecords } from "@/lib/api/queries";
import type { RecordSource } from "@/lib/reference-fields";
import { str } from "@/lib/values";
import { SEARCH_DELAY_MS } from "./record-picker";
import { RecordRowsSkeleton } from "./skeletons";

const LIMIT = 20;

type Props = {
  id: string;
  source: RecordSource;
  value: string;
  onChange: (value: string) => void;
  /** Called with the whole record when one is picked. */
  onRecord?: (record: ControlRecord) => void;
  invalid?: boolean;
};

const valueOf = (r: ControlRecord, source: RecordSource) => (source.value === "title" ? r.title || r.reference : r.reference);

/**
 * v13's "Find a record": a search box over the matching records, listed as buttons to pick from.
 * Searches the server as you type; for sheets with room to show the list (RecordPicker is the compact version).
 */
export function RecordList({ id, source, value, onChange, onRecord, invalid }: Props) {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setSearch(input.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(t);
  }, [input]);
  const res = useModuleRecords(source.slug, { search: search || undefined, limit: LIMIT });
  const docs = res.data?.docs ?? [];
  // A new search (or the first load) shows skeleton rows; a background refresh keeps the current list.
  const loading = res.isFetching && (!res.data || res.isPlaceholderData);

  return (
    <div className="grid min-w-0 gap-5">
      <InputGroup className="h-11 rounded-[7px] border-[#c7d2e1]" aria-invalid={invalid}>
        <InputGroupAddon>
          <Search className="size-5" aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          id={id}
          type="search"
          className=" text-[14px]"
          value={input}
          placeholder="Search by reference or name"
          aria-controls={`${id}-list`}
          onChange={(e) => setInput(e.target.value)}
        />
      </InputGroup>
      <div id={`${id}-list`} className="workflow-records" role="group" aria-label="Matching records" aria-busy={res.isFetching}>
        {!loading && docs.map((r) => {
          const v = valueOf(r, source);
          const main = source.value === "title" ? v : r.reference;
          const rest = [source.value === "title" ? "" : r.title, r.status, ...Object.values(r.cells).map(str)].filter((x) => x && x !== main);
          const detail = [...new Set(rest)].slice(0, 4).join(" · ");
          return (
            <Item key={r.id} asChild variant="outline" size="sm">
              <button
                type="button"
                aria-pressed={v === value}
                title={[main, detail].filter(Boolean).join(" — ")}
                onClick={() => {
                  onChange(v);
                  onRecord?.(r);
                }}
              >
                <ItemContent className="min-w-0">
                  <ItemTitle className="block w-full truncate">{main}</ItemTitle>
                  {detail && <ItemDescription className="text-pretty break-words">{detail}</ItemDescription>}
                </ItemContent>
              </button>
            </Item>
          );
        })}
        {loading && <RecordRowsSkeleton />}
        {!loading && !docs.length && <p className="muted m-0">{res.error ? res.error.message : "No matching records."}</p>}
      </div>
    </div>
  );
}
