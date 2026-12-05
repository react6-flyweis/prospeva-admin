"use client";

import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import { fmt } from "@/components/common/result-view";
import type { ControlRecord, RecordDetail } from "@/lib/api/schemas";
import { humanize } from "@/lib/modules";
import { str } from "@/lib/values";

/** The detail's lists and objects (route, factors…), each opened in its own sheet from the record. */
export const detailBlocks = (detail: RecordDetail) => Object.entries(detail.detail).filter(([, v]) => v !== null && typeof v === "object");

/** Before the detail loads (or for lists without one): the row's own fields. */
export function CellList({ record: r }: { record: ControlRecord }) {
  return (
    <dl>
      <div>
        <dt>Reference</dt>
        <dd>{r.reference}</dd>
      </div>
      {Object.entries(r.cells).map(([k, v]) => (
        <div key={k}>
          <dt>{humanize(k)}</dt>
          <dd>{str(v) || "—"}</dd>
        </div>
      ))}
      {r.updatedAt && (
        <div>
          <dt>Last updated</dt>
          <dd>{new Date(r.updatedAt).toLocaleString()}</dd>
        </div>
      )}
    </dl>
  );
}

type Group = { title: string; rows: [string, string][] };

/**
 * GET /<slug>/records/:ref: the sections' fields and the detail's single values, shown inline.
 * Each section is a group, titled only when there is more than one; empty sections are skipped.
 * `.detail-groups` (globals.css) spaces the groups and drops the sheet's per-list margins.
 */
export function DetailSummary({ detail }: { detail: RecordDetail }) {
  const values = Object.entries(detail.detail)
    .filter(([k, v]) => (v === null || typeof v !== "object") && !k.startsWith("_"))
    .map(([k, v]) => [humanize(k), fmt(v)] as [string, string]);
  const groups: Group[] = [
    ...detail.sections.map((s) => ({ title: s.title, rows: s.fields.map((f) => [f.label, str(f.value) || "—"] as [string, string]) })),
    { title: "More details", rows: values },
  ].filter((g) => g.rows.length > 0);
  if (!groups.length) return null;
  const titled = groups.length > 1;

  return (
    <div className="detail-groups">
      {groups.map((g, i) => (
        <section key={i} aria-label={g.title || undefined}>
          {titled && g.title && <h3>{g.title}</h3>}
          <dl>
            {g.rows.map(([label, value], j) => (
              <div key={`${label}:${j}`}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

/** The record's history, for its own sheet: one row per event, styled like the "Find a record" list. */
export function Timeline({ items }: { items: RecordDetail["timeline"] }) {
  return (
    <ItemGroup className="gap-1.5">
      {items.map((t, i) => {
        const meta = [t.by, t.at && new Date(t.at).toLocaleString()].filter(Boolean).join(" • ");
        return (
          <Item key={i} role="listitem" variant="outline" size="sm" className="border-[#dbe3f0] bg-[#f8faff]">
            <ItemContent className="min-w-0">
              <ItemTitle className="font-bold text-[#14233c]">{t.action || "Update"}</ItemTitle>
              {t.note && <ItemDescription className="text-[13px] text-[#14233c] [overflow-wrap:anywhere]">{t.note}</ItemDescription>}
              {meta && <ItemDescription className="text-[12px] text-[#536580]">{meta}</ItemDescription>}
            </ItemContent>
          </Item>
        );
      })}
    </ItemGroup>
  );
}
