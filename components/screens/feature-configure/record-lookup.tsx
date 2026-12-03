"use client";

import { useDeferredValue, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { Status } from "@/components/common/display";
import { useFcLookup } from "@/lib/api/queries";

type Props = {
  id: string;
  value: string;
  onChange: (ref: string) => void;
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
  invalid?: boolean;
};

/** "Find a record": searches GET /feature-controls/lookup and fills the request's recordRef. */
export function RecordLookup({ id, value, onChange, placeholder, emptyText, disabled, invalid }: Props) {
  const [text, setText] = useState("");
  const q = useDeferredValue(text.trim());
  const lookup = useFcLookup(q);
  const hits = lookup.data?.results ?? [];

  if (value)
    return (
      <InputGroup>
        <InputGroupInput id={id} value={value} readOnly aria-invalid={invalid} />
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="icon-xs" aria-label="Clear the related record" onClick={() => onChange("")} disabled={disabled}>
            <X />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    );

  return (
    <div className="grid gap-2">
      <InputGroup>
        <InputGroupAddon>
          <Search aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          id={id}
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder || "Search services, requests or staged changes"}
          aria-invalid={invalid}
          disabled={disabled}
          autoComplete="off"
        />
        {lookup.isFetching && (
          <InputGroupAddon align="inline-end">
            <Spinner />
          </InputGroupAddon>
        )}
      </InputGroup>
      {q.length >= 2 && lookup.error && <p className="form-error m-0">{lookup.error.message}</p>}
      {q.length >= 2 && lookup.data && !hits.length && (
        <p className="muted m-0" role="status">
          {lookup.data.message || emptyText || "No matching records in this workspace."}
        </p>
      )}
      {hits.length > 0 && (
        <ul className="m-0 grid max-h-56 list-none gap-1 overflow-auto rounded-md border p-1" aria-label="Matching records">
          {hits.map((h) => (
            <li key={`${h.type}:${h.reference}`}>
              <Button
                type="button"
                variant="ghost"
                className="h-auto w-full justify-between gap-3 px-2 py-1.5 text-left font-normal"
                onClick={() => {
                  onChange(h.reference);
                  setText("");
                }}
              >
                <span className="min-w-0">
                  <b className="block truncate text-[13px]">{h.title || h.reference}</b>
                  <span className="block truncate text-[12px] text-[#728096]">{[h.reference, h.type, h.subtitle].filter(Boolean).join(" • ")}</span>
                </span>
                {h.status && <Status value={h.status} />}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
