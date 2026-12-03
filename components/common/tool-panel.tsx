"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { DialogField } from "@/lib/forms";
import { ActionDialog } from "./action-dialog";
import { Panel } from "./display";

type Props<T> = {
  title: string;
  intro?: React.ReactNode;
  buttonLabel: string;
  dialogTitle?: string;
  dialogDescription?: React.ReactNode;
  fields: DialogField[];
  /** A calculation or check: nothing is saved, so read-only roles may use it too. */
  run: (body: Record<string, unknown>) => Promise<T>;
  render: (result: T) => React.ReactNode;
};

/** A panel with a form that returns a result to show (a quote, a check). */
export function ToolPanel<T>({ title, intro, buttonLabel, dialogTitle, dialogDescription, fields, run, render }: Props<T>) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<T | null>(null);
  return (
    <Panel
      title={title}
      action={
        <Button variant="outline" onClick={() => setOpen(true)}>
          {buttonLabel}
        </Button>
      }
    >
      {intro}
      {result !== null && <div className="p-[15px]">{render(result)}</div>}
      {open && (
        <ActionDialog
          title={dialogTitle ?? buttonLabel}
          description={dialogDescription}
          fields={fields}
          submitLabel={buttonLabel}
          onSubmit={async (b) => setResult(await run(b))}
          onClose={() => setOpen(false)}
        />
      )}
    </Panel>
  );
}
