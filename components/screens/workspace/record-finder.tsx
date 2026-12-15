"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { Status } from "@/components/common/display";
import { SEARCH_DELAY_MS } from "@/components/common/record-picker";
import { RecordRowsSkeleton } from "@/components/common/skeletons";
import { useWorkspaceLookup } from "@/lib/api/queries";
import type { WsRecord, WsWorkspace } from "@/lib/api/schemas";
import { lookupExtras } from "@/lib/workspace";

type Props = {
  id: string;
  screen: string;
  workspace: WsWorkspace;
  /** The picked record's reference ("" for none). */
  value: string;
  onChange: (ref: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  /** Show only the picked record, with no search and no way to change it. */
  locked?: boolean;
};

/**
 * "Find a record", in the look of the old action sheets' RecordList: a search box over the matching records,
 * listed as buttons with a status pill; the picked one stays pressed (press it again to clear it). The rows come from the
 * workspace: its first records until something is typed, then the server's lookup for this action.
 */
export function RecordFinder({ id, screen, workspace: w, value, onChange, disabled, invalid, locked }: Props) {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setSearch(input.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(t);
  }, [input]);
  const lookup = useWorkspaceLookup(screen, w.action.key, search, !locked && search.length > 0, lookupExtras(screen, search));
  const found: WsRecord[] = search ? (lookup.data ?? []) : w.records;
  // The record the sheet was opened for stays in the list even when it isn't among the first records.
  const all = !search && w.record && !found.some((r) => r.reference === w.record!.reference) ? [w.record, ...found] : found;
  const docs = locked ? all.filter((r) => r.reference === value) : all;
  // A new search shows skeleton rows; a background refresh keeps the current list.
  const loading = !!search && lookup.isFetching && (!lookup.data || lookup.isPlaceholderData);

  return (
    <div className="grid min-w-0 gap-5">
      {!locked && (
      <InputGroup className="h-11 rounded-[7px] border-[#c7d2e1]" aria-invalid={invalid}>
        <InputGroupAddon>
          <Search className="size-5" aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          id={id}
          type="search"
          className="text-[14px]"
          value={input}
          placeholder={w.search.placeholder || "Search by reference or name"}
          aria-controls={`${id}-list`}
          disabled={disabled}
          autoComplete="off"
          onChange={(e) => setInput(e.target.value)}
        />
      </InputGroup>
      )}
      <div id={`${id}-list`} className="workflow-records" role="group" aria-label="Matching records" aria-busy={lookup.isFetching}>
        {!loading &&
          docs.map((r) => {
            // Name and the subtitle's parts, without the status (shown as a pill) or repeats.
            const parts = [r.title, ...r.subtitle.split(" · ")].map((x) => x.trim());
            const detail = [...new Set(parts.filter((x) => x && x !== r.reference && x !== r.status))].join(" · ");
            const pressed = r.reference === value;
            return (
              <Item key={r.reference} asChild variant="outline" size="sm">
                <button
                  type="button"
                  aria-pressed={pressed}
                  disabled={disabled || locked}
                  title={[r.reference, detail].filter(Boolean).join(" — ")}
                  onClick={() => onChange(pressed ? "" : r.reference)}
                >
                  <ItemContent className="min-w-0">
                    <ItemTitle className="block w-full truncate">{r.reference}</ItemTitle>
                    {detail && <ItemDescription className="text-pretty break-words">{detail}</ItemDescription>}
                  </ItemContent>
                  {r.status && (
                    <ItemActions>
                      <Status value={r.status} />
                    </ItemActions>
                  )}
                </button>
              </Item>
            );
          })}
        {loading && <RecordRowsSkeleton />}
        {!loading && !docs.length && (
          <p className="muted m-0">{search && lookup.error ? lookup.error.message : w.search.empty || "No matching records."}</p>
        )}
      </div>
    </div>
  );
}
