"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { Panel } from "@/components/common/display";
import { DetailsSkeleton } from "@/components/common/skeletons";
import { EmptyState } from "@/components/common/states";
import { ActionDialog } from "@/components/common/action-dialog";
import { endpoints } from "@/lib/api/endpoints";
import type { ViewAsUserSearch } from "@/lib/api/schemas";
import { useApiWrite, useViewAsUserSearch } from "@/lib/api/queries";
import { useReadOnly } from "@/lib/navigation";
import { searchSchema, type SearchValues } from "@/lib/forms";

/** Finds the people and organizations a support view can target (GET /view-as-user/search). */
export function ViewAsUserLookup() {
  const [search, setSearch] = useState("");
  const readOnly = useReadOnly();
  const start = useApiWrite("view-as-user", { inlineErrors: true });
  const [target, setTarget] = useState<ViewAsUserSearch["results"][number] | null>(null);
  const form = useForm<SearchValues>({ resolver: zodResolver(searchSchema), defaultValues: { search: "" } });
  const res = useViewAsUserSearch(search);
  const results = res.data?.results;
  const pending = res.isFetching;
  const error = form.formState.errors.search;
  return (
    <div>
      <Panel title="Find a user or organization">
        <form className="flex gap-2.5 p-[15px]" onSubmit={form.handleSubmit((v) => setSearch(v.search))} noValidate aria-busy={pending}>
          <Field className="flex-1" data-invalid={!!error}>
            <FieldLabel htmlFor="view-as-user-search" className="sr-only">
              Name, phone or email
            </FieldLabel>
            <InputGroup className="h-9 bg-white">
              <InputGroupAddon>
                <Search aria-hidden="true" />
              </InputGroupAddon>
              <InputGroupInput
                id="view-as-user-search"
                type="search"
                placeholder="Name, phone or email"
                aria-invalid={!!error}
                disabled={pending}
                {...form.register("search")}
              />
            </InputGroup>
          </Field>
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            {pending ? "Searching…" : "Search"}
          </Button>
        </form>
        <FieldError className="form-error" style={{ margin: "0 15px 12px" }} errors={[error]} />
        {pending && (
          <div className="sheet-body">
            <DetailsSkeleton rows={6} label="Looking up user…" />
          </div>
        )}
        {res.error && !pending && <EmptyState description={res.error.message} />}
        {results && !pending && !results.length && <EmptyState description="No matches." />}
        {results && !pending && results.length > 0 && (
          <div className="sheet-body">
            <dl>
              {results.map((r) => (
                <div key={r.targetRef}>
                  <dt>
                    {r.targetType} • {r.targetRef}
                  </dt>
                  <dd className="flex items-start justify-between gap-2">
                    <span>
                      {r.targetName}
                      {r.detail && <small className="block font-normal text-[#728096]">{r.detail}</small>}
                    </span>
                    <Button variant="outline" size="sm" disabled={readOnly} onClick={() => setTarget(r)}>
                      Start view
                    </Button>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="muted mx-0">Sessions are read-only, last 15 minutes and are logged. The user isn&apos;t asked for a password.</p>
          </div>
        )}
      </Panel>
      {target && (
        <ActionDialog
          title={`View as ${target.targetName || target.targetRef}`}
          description="Opens an audited, read-only session. Open it from the sessions table to see what the user sees."
          fields={[
            { key: "reason", label: "Reason", type: "textarea", required: true },
            { key: "caseRef", label: "Support case", type: "record", required: true, source: { slug: "support-cases" } },
          ]}
          submitLabel="Start view"
          onSubmit={(b) =>
            start.mutateAsync(() =>
              endpoints.startVasSession({ targetType: target.targetType, targetRef: target.targetRef, reason: String(b.reason), caseRef: String(b.caseRef) }),
            )
          }
          onClose={() => setTarget(null)}
        />
      )}
    </div>
  );
}
