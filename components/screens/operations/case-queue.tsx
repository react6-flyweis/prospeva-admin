"use client";

import { useDeferredValue, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Panel, Status } from "@/components/common/display";
import { RecordsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { SimpleTable } from "@/components/common/simple-table";
import { useOpsCases } from "@/lib/api/queries";
import type { OpsCase } from "@/lib/api/schemas";
import { humanize, pageByKey } from "@/lib/modules";
import { useSheet } from "@/lib/use-sheet";
import { CaseSheet } from "./case-sheet";
import { formatWhen } from "./format";

const ALL = "All";

/** GET /operations/cases: every case waiting on staff, filtered and paged on the server. A row opens its case sheet. */
export function CaseQueue() {
  const [text, setText] = useState("");
  const [kind, setKind] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [page, setPage] = useState(1);
  const search = useDeferredValue(text.trim());
  const cases = useOpsCases({ kind, status, search: search || undefined }, page);
  const sheet = useSheet<string>();
  const d = cases.data;

  const filter = (id: string, label: string, value: string, options: string[], set: (v: string) => void) => (
    <Field className="sm:w-56">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        value={value}
        onValueChange={(v) => {
          set(v);
          setPage(1);
        }}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(options.length ? options : [ALL]).map((o) => (
            <SelectItem key={o} value={o}>
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );

  return (
    <Panel title={`Case queue${d ? ` (${d.totalDocs})` : ""}`}>
      <div className="restriction-toolbar">
        <Field className="flex-1">
          <FieldLabel htmlFor="ops-search">Search cases</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              id="ops-search"
              type="search"
              value={text}
              placeholder="Name or reference"
              onChange={(e) => {
                setText(e.target.value);
                setPage(1);
              }}
            />
          </InputGroup>
        </Field>
        {filter("ops-kind", "Kind", kind, d?.filters.kinds ?? [], setKind)}
        {filter("ops-status", "Status", status, d?.filters.statuses ?? [], setStatus)}
      </div>
      {cases.error && !d && <ErrorState message={cases.error.message} onRetry={() => cases.refetch()} />}
      {!d && !cases.error && <RecordsSkeleton rows={5} label="Loading cases…" />}
      {d && (
        <div aria-busy={cases.isFetching}>
          <SimpleTable<OpsCase>
            label="Case queue"
            rows={d.docs}
            rowKey={(r) => r.reference}
            empty={d.empty || "No cases match these filters."}
            columns={[
              {
                key: "reference",
                label: "Case",
                render: (r) => (
                  <Button variant="link" className="h-auto p-0 text-left" onClick={() => sheet.show(r.reference)}>
                    {r.reference}
                  </Button>
                ),
              },
              { key: "title", label: "Name" },
              { key: "kind", label: "Kind" },
              { key: "status", label: "Status", render: (r) => <Status value={r.status} /> },
              { key: "assignee", label: "Assignee" },
              { key: "submitted", label: "Submitted", render: (r) => formatWhen(r.submitted) },
              { key: "source", label: "Source", render: (r) => pageByKey(r.source)?.name ?? humanize(r.source) },
            ]}
          />
        </div>
      )}
      {d && d.totalPages > 1 && (
        <div className="table-pagination">
          <span>{d.summary || `Page ${d.page} of ${d.totalPages}`}</span>
          <Button variant="outline" size="sm" disabled={page <= 1 || cases.isFetching} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <Button variant="outline" size="sm" disabled={page >= d.totalPages || cases.isFetching} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}
      {sheet.item && <CaseSheet key={sheet.key} open={sheet.open} reference={sheet.item} onClose={sheet.close} />}
    </Panel>
  );
}
