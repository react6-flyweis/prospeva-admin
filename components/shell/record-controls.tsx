"use client";

import { useEffect, useRef } from "react";
import { LinkRows, type LinkRow } from "@/components/common/link-rows";
import { parseWorkspacePath, type ControlRecord, type RecordDetail, type RowAction, type ScreenAction } from "@/lib/api/schemas";
import { useWorkspaceActionKeys } from "@/lib/api/queries";
import { humanize } from "@/lib/modules";
import { useUI } from "@/lib/stores/ui";
import { useSheet } from "@/lib/use-sheet";
import { screenActionInitial, useRecordScreenActions } from "@/components/screens/module/record-screen-actions";
import { ScreenActionSheet } from "@/components/screens/module/screen-action-sheet";
import { RecordActionSheet } from "./record-action-sheet";
import { BlockView } from "./record-block-view";
import { Timeline, detailBlocks } from "./record-detail-view";
import { SubSheet } from "./sub-sheet";

type Open =
  | { kind: "timeline" }
  | { kind: "block"; key: string }
  | { kind: "action"; action: RowAction }
  | { kind: "request"; action: ScreenAction };

/**
 * The record's "Connected controls": the server's connected controls (timeline, evidence, controlled
 * action), its detail blocks, its own actions, then screen actions that take it. Action keys the screen's
 * workspace takes open the workspace sheet over the record (a review request); the rest open their own
 * sheet. `initialAction` opens that action straight away.
 */
export function RecordControls({ record, detail, initialAction }: { record: ControlRecord; detail?: RecordDetail; initialAction?: string }) {
  const requests = useRecordScreenActions(record);
  const wsKeys = useWorkspaceActionKeys(record.module);
  const openWorkspace = useUI((s) => s.openWorkspace);
  // Kept after closing so the sheet can animate out.
  const sheet = useSheet<Open>();
  const setOpen = sheet.show;
  const { item: open, open: isOpen, key, close } = sheet;
  const inWorkspace = (k: string) => !!wsKeys.data?.has(k);
  const toWorkspace = (action: string) => openWorkspace({ screen: record.module, action, record: record.reference });

  // A card's action button opens the record with that action: once it's known where the action goes, open it.
  const started = useRef(false);
  useEffect(() => {
    if (started.current || !initialAction || wsKeys.isPending) return;
    started.current = true;
    if (inWorkspace(initialAction)) toWorkspace(initialAction);
    else {
      const a = record.actions.find((x) => x.key === initialAction);
      if (a) setOpen({ kind: "action", action: a });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the keys arrive
  }, [wsKeys.isPending]);

  const connected = (detail?.connectedControls ?? []).flatMap((c) => {
    const target = parseWorkspacePath(c.path);
    return target ? [{ key: `connected:${c.key}`, label: c.label, onClick: () => openWorkspace({ ...target, record: target.record ?? record.reference }) }] : [];
  });
  // A block the server also offers as an action ("View route") is left to the action, which is role-checked and audited.
  const actionLabels = new Set([...record.actions, ...requests.actions].map((a) => a.label.toLowerCase()));
  const blockLabel = (k: string) => `View ${humanize(k).toLowerCase()}`;
  const blocks = (detail ? detailBlocks(detail) : []).filter(([k]) => !actionLabels.has(blockLabel(k).toLowerCase()));
  // The server's "View activity timeline" opens the workspace with the timeline, so it replaces the local one.
  const localTimeline = !!detail?.timeline.length && !connected.some((c) => c.key === "connected:activityTimeline");

  const rows: LinkRow[] = [
    ...connected,
    ...(localTimeline ? [{ key: "timeline", label: "View activity timeline", onClick: () => setOpen({ kind: "timeline" }) }] : []),
    ...blocks.map(([k]) => ({ key: `block:${k}`, label: blockLabel(k), onClick: () => setOpen({ kind: "block", key: k }) })),
    ...record.actions.map((a) => ({
      key: `action:${a.key}`,
      label: a.label,
      onClick: () => (inWorkspace(a.key) ? toWorkspace(a.key) : setOpen({ kind: "action", action: a })),
    })),
    ...requests.actions.map((a) => ({
      key: `request:${a.key}`,
      label: a.label,
      onClick: () => (inWorkspace(a.key) ? toWorkspace(a.key) : setOpen({ kind: "request", action: a })),
    })),
  ];
  const block = open?.kind === "block" ? blocks.find(([k]) => k === open.key) : undefined;

  return (
    <>
      {rows.length > 0 && <LinkRows title="Connected controls" rows={rows} />}
      {!record.actions.length && !requests.actions.length && !connected.length && (
        <p className="muted" style={{ padding: "0 15px" }}>
          No actions are available for this record with your role and its status.
        </p>
      )}
      {open?.kind === "timeline" && detail && (
        <SubSheet key={key} open={isOpen} title="Activity timeline" description={record.reference} onClose={close}>
          <Timeline items={detail.timeline} />
        </SubSheet>
      )}
      {block && (
        <SubSheet key={key} open={isOpen} title={humanize(block[0])} description={record.reference} onClose={close}>
          <BlockView value={block[1]} />
        </SubSheet>
      )}
      {open?.kind === "action" && <RecordActionSheet key={key} open={isOpen} record={record} action={open.action} onClose={close} />}
      {open?.kind === "request" && requests.screen && (
        <ScreenActionSheet key={key} open={isOpen} screen={requests.screen} action={open.action} initial={screenActionInitial(record, open.action)} onClose={close} />
      )}
    </>
  );
}
