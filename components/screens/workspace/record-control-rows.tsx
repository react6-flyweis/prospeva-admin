"use client";

import { LinkRows } from "@/components/common/link-rows";
import { useWorkspaceActionKeys } from "@/lib/api/queries";
import { useUI } from "@/lib/stores/ui";
import { RECORD_CONTROLS } from "@/lib/workspace";

/**
 * "Connected controls" for a record whose detail route sends no `connectedControls` (Approvals): the record
 * actions the screen's workspace lists, each opening the workspace for this record.
 */
export function RecordControlRows({ screen, reference }: { screen: string; reference: string }) {
  const keys = useWorkspaceActionKeys(screen).data;
  const openWorkspace = useUI((s) => s.openWorkspace);
  const rows = RECORD_CONTROLS.filter((c) => keys?.has(c.key)).map((c) => ({
    key: c.key,
    label: c.label,
    onClick: () => openWorkspace({ screen, action: c.key, record: reference }),
  }));
  if (!rows.length) return null;
  return <LinkRows title="Connected controls" rows={rows} />;
}
