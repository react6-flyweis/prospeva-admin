"use client";

import { Field, FieldLabel } from "@/components/ui/field";
import { EmptyState } from "@/components/common/states";
import type { WsWorkspace } from "@/lib/api/schemas";
import { RecordContext } from "./record-context";
import { RecordFinder } from "./record-finder";

type Props = {
  screen: string;
  workspace: WsWorkspace;
  record: string;
  onRecord: (ref: string) => void;
  /** The sheet was opened on a record: show it without search. */
  lockRecord?: boolean;
};

/** A read-only action (`mode: "view"`): pick a record and see its details. No form, no request. */
export function WorkspaceView({ screen, workspace: w, record, onRecord, lockRecord }: Props) {
  return (
    <div className="grid gap-4">
      <Field className="form-field">
        <FieldLabel htmlFor="ws-view-record" className="font-normal">
          {w.search.label || "Record"}
        </FieldLabel>
        <RecordFinder id="ws-view-record" screen={screen} workspace={w} value={record} onChange={onRecord} locked={lockRecord} />
      </Field>
      {w.context ? (
        <RecordContext context={w.context} action={w.action.key} />
      ) : (
        <EmptyState description={record ? "Nothing is recorded for this record yet." : "Pick a record to see its details."} />
      )}
    </div>
  );
}
