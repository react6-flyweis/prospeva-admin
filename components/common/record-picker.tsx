"use client";

import { useEffect, useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { ControlRecord } from "@/lib/api/schemas";
import { useModuleRecords } from "@/lib/api/queries";
import type { RecordSource } from "@/lib/reference-fields";
import { cn } from "@/lib/utils";
import { str } from "@/lib/values";

type Option = { value: string; label: string };

const SEARCH_DELAY_MS = 300;
const LIMIT = 20;

/** Reference, then the title (or first cell when rows have none), then the status. */
function optionOf(r: ControlRecord, valueOf: RecordSource["value"]): Option {
  const name = r.title || str(Object.values(r.cells)[0] ?? "");
  const value = valueOf === "title" ? r.title || r.reference : r.reference;
  const label = valueOf === "title" ? value : [r.reference, name].filter(Boolean).join(" · ");
  return { value, label: r.status ? `${label} (${r.status})` : label };
}

type Props = {
  id: string;
  source: RecordSource;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  placeholder?: string;
};

/**
 * Pick a record of another screen instead of typing its reference. Searches the server as you type.
 * Radix Popover + cmdk (the shadcn combobox), so it works inside Radix dialogs and sheets.
 */
export function RecordPicker({ id, source, value, onChange, invalid, disabled, placeholder = "Choose…" }: Props) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  // The label of the last pick, so it still shows after the search changes.
  const [picked, setPicked] = useState<Option | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setSearch(input), SEARCH_DELAY_MS);
    return () => clearTimeout(t);
  }, [input]);

  const res = useModuleRecords(source.slug, { search: search || undefined, limit: LIMIT }, { enabled: open || !!value });
  const options = (res.data?.docs ?? []).map((r) => optionOf(r, source.value));
  const label = options.find((o) => o.value === value)?.label ?? (picked?.value === value ? picked.label : value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid}
          disabled={disabled}
          className={cn("w-full justify-between font-normal", !value && "text-muted-foreground")}
        >
          <span className="truncate">{label || placeholder}</span>
          <ChevronsUpDown className="opacity-50" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
        {/* The server filters; cmdk only handles the keyboard. */}
        <Command shouldFilter={false}>
          <CommandInput placeholder="Search by reference or name…" value={input} onValueChange={setInput} />
          <CommandList>
            <CommandEmpty>{res.isFetching ? "Searching…" : "No matches."}</CommandEmpty>
            {options.map((o) => (
              <CommandItem
                key={o.value}
                value={o.value}
                onSelect={() => {
                  setPicked(o);
                  onChange(o.value);
                  setOpen(false);
                }}
              >
                {o.label}
                <Check className={cn("ml-auto", o.value === value ? "opacity-100" : "opacity-0")} aria-hidden="true" />
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
