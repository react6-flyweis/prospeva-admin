"use client";

import { useDeferredValue, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Panel } from "@/components/common/display";
import { RecordsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { endpoints } from "@/lib/api/endpoints";
import { useRestrictionRegister } from "@/lib/api/queries";
import { useFileExport } from "@/lib/use-export";
import { RestrictionCard } from "./restriction-card";

const ALL = "All";
const PAGE_SIZE = 10;

/** The restriction register, paged and filtered on the server. Export downloads the server's CSV for the same filter. */
export function RestrictionRegister({ statuses, readOnly }: { statuses: string[]; readOnly: boolean }) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState(ALL);
  const [page, setPage] = useState(1);
  const search = useDeferredValue(text.trim());
  const query = { search: search || undefined, status: status === ALL ? undefined : status, page, limit: PAGE_SIZE };
  const reg = useRestrictionRegister(query);
  const exporter = useFileExport();
  const d = reg.data;

  return (
    <Panel
      title={`Restriction register${d ? ` (${d.totalDocs})` : ""}`}
      action={
        <Button variant="outline" disabled={exporter.isPending} onClick={() => exporter.mutate(() => endpoints.restrictionRegisterExport({ search: query.search, status: query.status }))}>
          {exporter.isPending && <Spinner />}
          Export register
        </Button>
      }
    >
      <div className="restriction-toolbar">
        <Field className="flex-1">
          <FieldLabel htmlFor="rst-search">Search restrictions</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              id="rst-search"
              type="search"
              value={text}
              placeholder="Name, account ID, reference or scope"
              onChange={(e) => {
                setText(e.target.value);
                setPage(1);
              }}
            />
          </InputGroup>
        </Field>
        <Field className="sm:w-60">
          <FieldLabel htmlFor="rst-status">Status</FieldLabel>
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
          >
            <SelectTrigger id="rst-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[ALL, ...statuses].map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      {reg.error && !d && <ErrorState message={reg.error.message} onRetry={() => reg.refetch()} />}
      {!d && !reg.error && <RecordsSkeleton rows={3} label="Loading restrictions…" />}
      {d && !d.docs.length && <p className="restriction-empty">{d.empty || "No matching restrictions."}</p>}
      <div aria-busy={reg.isFetching}>
        {d?.docs.map((r) => (
          <RestrictionCard key={r.reference} restriction={r} readOnly={readOnly} />
        ))}
      </div>
      {d && d.totalPages > 1 && (
        <div className="table-pagination">
          <span>{d.summary || `Page ${d.page} of ${d.totalPages}`}</span>
          <Button variant="outline" size="sm" disabled={page <= 1 || reg.isFetching} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <Button variant="outline" size="sm" disabled={page >= d.totalPages || reg.isFetching} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}
    </Panel>
  );
}
