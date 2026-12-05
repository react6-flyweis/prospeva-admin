"use client";

import type { ControlRecord, ScreenAction } from "@/lib/api/schemas";
import { useScreen } from "@/lib/api/queries";
import { REFERENCE_FIELDS } from "@/lib/reference-fields";
import { SCREEN_EXTRAS } from "@/components/screens/extras";
import type { ScreenActionInitial } from "./screen-action-sheet";

/** The action's field that names a record of `module` (e.g. Exception Center's "Escalate to incident" takes `exceptionRef`). */
const fieldFor = (a: ScreenAction, module: string) => a.fields.find((f) => REFERENCE_FIELDS[f.key]?.slug === module);

/**
 * Screen actions that take this record, offered from its sheet with the record already chosen.
 * The screen is usually cached, since the sheet opens from that screen.
 */
export function useRecordScreenActions(record: ControlRecord | null) {
  const screen = useScreen(record?.module).data;
  if (!screen || !record) return { screen, actions: [] as ScreenAction[] };
  const handled = SCREEN_EXTRAS[record.module]?.handles ?? [];
  const actions = screen.actions.filter((a) => a.kind !== "link" && a.kind !== "ai" && !handled.includes(a.key) && fieldFor(a, record.module));
  return { screen, actions };
}

/** The action's form values with this record filled in. */
export function screenActionInitial(record: ControlRecord, a: ScreenAction): ScreenActionInitial {
  const f = fieldFor(a, record.module)!;
  const value = REFERENCE_FIELDS[f.key].value === "title" ? record.title || record.reference : record.reference;
  return { fields: { [f.key]: value }, records: { [f.key]: record } };
}
