"use client";

import { humanize } from "@/lib/modules";
import { isObj, str, type Obj } from "@/lib/values";

/** Internal or already-shown fields left out of item lines. */
const HIDDEN = new Set(["_id", "id", "key"]);
const TITLE_KEYS = ["label", "title", "name"];
const NOTE_KEYS = ["note", "description"];

/** A value as text: booleans read Yes/No, empty reads "—". */
export const fmt = (v: unknown) => (typeof v === "boolean" ? (v ? "Yes" : "No") : v === null || v === undefined || v === "" ? "—" : str(v));

const isScalar = (v: unknown) => v === null || typeof v !== "object";

/** One list item: its title in bold, other scalars inline, its note below. */
function ItemLine({ item }: { item: Obj }) {
  const titleKey = TITLE_KEYS.find((k) => typeof item[k] === "string");
  const noteKey = NOTE_KEYS.find((k) => typeof item[k] === "string" && k !== titleKey);
  const rest = Object.entries(item).filter(([k, v]) => isScalar(v) && !HIDDEN.has(k) && k !== titleKey && k !== noteKey && !k.startsWith("_"));
  return (
    <li>
      {titleKey && <b>{str(item[titleKey])}</b>}
      {rest.length > 0 && (
        <span className="text-[#526077]">
          {titleKey && " · "}
          {rest.map(([k, v]) => `${humanize(k)}: ${fmt(v)}`).join(" · ")}
        </span>
      )}
      {noteKey && <div className="text-[11px] font-normal text-[#728096]">{str(item[noteKey])}</div>}
    </li>
  );
}

function List({ items }: { items: unknown[] }) {
  if (!items.length) return <>—</>;
  return (
    <ul className="m-0 grid list-none gap-2 p-0 text-[12px]">
      {items.map((x, i) => (isObj(x) ? <ItemLine key={i} item={x} /> : <li key={i}>{fmt(x)}</li>))}
    </ul>
  );
}

/** Shows response data: lists as one line per item, objects as label/value rows, scalars as text. */
export function ResultView({ value }: { value: unknown }) {
  if (Array.isArray(value)) return <List items={value} />;
  if (!isObj(value)) return value == null || value === "" ? null : <p className="muted">{fmt(value)}</p>;
  const entries = Object.entries(value).filter(([k]) => !k.startsWith("_"));
  if (!entries.length) return null;
  return (
    <dl>
      {entries.map(([k, v]) => (
        <div key={k}>
          <dt>{humanize(k)}</dt>
          <dd>{Array.isArray(v) ? <List items={v} /> : isObj(v) ? <List items={[v]} /> : fmt(v)}</dd>
        </div>
      ))}
    </dl>
  );
}
