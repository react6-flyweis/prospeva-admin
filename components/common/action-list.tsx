"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import type { Envelope } from "@/lib/api/client";
import type { ListPage } from "@/lib/api/schemas";
import { useApiList, useApiWrite } from "@/lib/api/queries";
import type { DialogField } from "@/lib/forms";
import { useReadOnly } from "@/lib/navigation";
import { ActionDialog } from "./action-dialog";
import { Panel } from "./display";
import { SimpleTable, type SimpleColumn } from "./simple-table";
import { RecordsSkeleton } from "./skeletons";
import { ErrorState } from "./states";

type Write = Promise<Envelope<unknown>>;

/** A button on each row. With `fields` it opens a dialog first; without, it runs at once. */
export type ListAction<T> = {
  label: string;
  show?: (row: T) => boolean;
  fields?: DialogField[] | ((row: T) => DialogField[]);
  title?: (row: T) => string;
  description?: (row: T) => React.ReactNode;
  destructive?: boolean;
  /** Reads (view, download) stay enabled for read-only roles. */
  read?: boolean;
  /** Opens a read-only dialog with this content instead of running anything (detail views). */
  view?: (row: T) => React.ReactNode;
  run?: (row: T, body: Record<string, unknown>) => Write | Promise<unknown>;
};

/** The "New …" button in the panel header. */
export type CreateAction = { label: string; title?: string; description?: React.ReactNode; fields: DialogField[]; submitLabel?: string; run: (body: Record<string, unknown>) => Write };

type Props<T> = {
  /** Screen slug: the list's query key sits under it, and every write here refreshes that screen. */
  slug: string;
  listKey: string;
  title: string;
  fetch: (page: number) => Promise<ListPage<T>>;
  columns: SimpleColumn<T>[];
  rowKey: (row: T) => string;
  actions?: ListAction<T>[];
  create?: CreateAction;
  empty?: string;
  /** Extra content under the header (help text, a summary). */
  intro?: React.ReactNode;
};

type Open<T> = { kind: "row"; action: ListAction<T>; row: T } | { kind: "view"; action: ListAction<T>; row: T } | { kind: "create" };

/** A server list with row actions and an optional create form, for the area panels under a screen. */
export function ActionList<T extends object>({ slug, listKey, title, fetch, columns, rowKey, actions = [], create, empty, intro }: Props<T>) {
  const readOnly = useReadOnly();
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Open<T> | null>(null);
  const list = useApiList(slug, listKey, fetch, page);
  const dialogWrite = useApiWrite(slug, { inlineErrors: true });
  const quickWrite = useApiWrite(slug);
  const d = list.data;

  const runQuick = (a: ListAction<T>, row: T) => {
    // Writes go through the mutation (toast + refresh); reads (downloads) just run.
    if (!a.run) return;
    if (!a.read) return quickWrite.mutate(() => a.run!(row, {}) as Write);
    Promise.resolve(a.run(row, {})).catch((e: Error) => toast.error(e.message));
  };

  const rowButtons = (row: T) => (
    <div className="flex flex-wrap justify-end gap-1.5">
      {actions
        .filter((a) => !a.show || a.show(row))
        .map((a) => {
          const busy = quickWrite.isPending && open === null;
          return (
            <Button
              key={a.label}
              size="sm"
              variant={a.destructive ? "ghost" : "outline"}
              className={a.destructive ? "text-[#c52b3b]" : undefined}
              disabled={(!a.read && !a.view && readOnly) || busy}
              onClick={() => (a.view ? setOpen({ kind: "view", action: a, row }) : a.fields ? setOpen({ kind: "row", action: a, row }) : runQuick(a, row))}
            >
              {a.label}
            </Button>
          );
        })}
    </div>
  );

  return (
    <Panel
      title={`${title}${d && d.totalDocs ? ` (${d.totalDocs})` : ""}`}
      action={
        create && (
          <Button variant="outline" disabled={readOnly} onClick={() => setOpen({ kind: "create" })}>
            {create.label}
          </Button>
        )
      }
    >
      {intro}
      {list.error && !d && <ErrorState message={list.error.message} onRetry={() => list.refetch()} />}
      {!d && !list.error && <RecordsSkeleton rows={2} label={`Loading ${title.toLowerCase()}…`} />}
      {d && (
        <SimpleTable
          label={title}
          rows={d.docs}
          rowKey={rowKey}
          empty={d.empty || empty || "Nothing here yet."}
          columns={actions.length ? [...columns, { key: "__actions", label: "", render: rowButtons }] : columns}
        />
      )}
      {d && d.totalPages > 1 && (
        <div className="table-pagination">
          <span>{d.summary || `Page ${d.page} of ${d.totalPages}`}</span>
          {list.isFetching && <Spinner />}
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <Button variant="outline" size="sm" disabled={page >= d.totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}
      {open?.kind === "create" && create && (
        <ActionDialog
          title={create.title ?? create.label}
          description={create.description}
          fields={create.fields}
          submitLabel={create.submitLabel ?? "Save"}
          onSubmit={(body) => dialogWrite.mutateAsync(() => create.run(body))}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.kind === "row" && (
        <ActionDialog
          title={open.action.title?.(open.row) ?? open.action.label}
          description={open.action.description?.(open.row)}
          fields={typeof open.action.fields === "function" ? open.action.fields(open.row) : (open.action.fields ?? [])}
          submitLabel={open.action.label}
          destructive={open.action.destructive}
          onSubmit={(body) => dialogWrite.mutateAsync(() => open.action.run!(open.row, body) as Write)}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.kind === "view" && (
        <Dialog open onOpenChange={(o) => !o && setOpen(null)}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>{open.action.title?.(open.row) ?? open.action.label}</DialogTitle>
              {open.action.description && <DialogDescription>{open.action.description(open.row)}</DialogDescription>}
            </DialogHeader>
            {open.action.view!(open.row)}
          </DialogContent>
        </Dialog>
      )}
    </Panel>
  );
}

/** An unpaged array as one list page, for lists that arrive inside another response. */
export const onePage = <T,>(docs: T[], empty?: string): ListPage<T> => ({ docs, totalDocs: docs.length, page: 1, totalPages: 1, summary: "", empty });

/** Common dialog fields. */
export const noteField = (label = "Note", required = true): DialogField => ({ key: "note", label, type: "textarea", required });
export const reasonField = (label = "Reason"): DialogField => ({ key: "reason", label, type: "textarea", required: true });
