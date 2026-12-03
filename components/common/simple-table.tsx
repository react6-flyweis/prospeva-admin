"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export type SimpleColumn<T> = { key: string; label: string; render?: (row: T) => React.ReactNode };

/** A short list that needs no paging, sorting or export (balances, batches, statements). */
export function SimpleTable<T extends object>({
  columns,
  rows,
  rowKey,
  empty = "Nothing to show.",
  label,
}: {
  columns: SimpleColumn<T>[];
  rows: T[];
  rowKey: (row: T, i: number) => string;
  empty?: string;
  label?: string;
}) {
  if (!rows.length) return <p className="empty-state">{empty}</p>;
  return (
    <div className="revenue-table">
      <Table aria-label={label}>
        <TableHeader>
          <TableRow>
            {columns.map((c) => (
              <TableHead key={c.key}>{c.label}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r, i) => (
            <TableRow key={rowKey(r, i)}>
              {columns.map((c) => (
                <TableCell key={c.key}>{c.render ? c.render(r) : String((r as Record<string, unknown>)[c.key] ?? "—")}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
