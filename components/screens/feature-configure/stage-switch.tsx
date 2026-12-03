"use client";

import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { ActionDialog } from "@/components/common/action-dialog";
import { reasonField } from "@/components/common/action-list";
import { endpoints } from "@/lib/api/endpoints";
import type { ControlRecord } from "@/lib/api/schemas";
import { useApiWrite } from "@/lib/api/queries";
import { useReadOnly } from "@/lib/navigation";

/**
 * A service's on/off switch. Flipping it stages a change (with an impact check) instead of applying it:
 * the switch keeps showing the live state until the change is submitted and approved.
 */
export function StageSwitch({ record: r }: { record: ControlRecord }) {
  const readOnly = useReadOnly();
  const stage = useApiWrite("feature-controls", { inlineErrors: true });
  const [target, setTarget] = useState<boolean | null>(null);
  const name = r.title || r.reference;
  return (
    <>
      <Switch
        aria-label={`${name} is ${r.enabled ? "on" : "off"}. Stage a change`}
        checked={r.enabled === true}
        disabled={readOnly}
        onCheckedChange={(on) => setTarget(on)}
      />
      {target !== null && (
        <ActionDialog
          title={`${target ? "Activate" : "Deactivate"} ${name}`}
          description="This stages the change and checks its impact. Nothing changes until you submit it from Staged changes and it is approved."
          fields={[reasonField(), { key: "availability", label: "Availability", placeholder: target ? "e.g. Pilot merchants (25)" : undefined }]}
          submitLabel="Stage change"
          onSubmit={(b) =>
            stage.mutateAsync(() =>
              endpoints.fcStageChange(r.reference, { enabled: target, reason: String(b.reason), availability: b.availability as string | undefined }),
            )
          }
          onClose={() => setTarget(null)}
        />
      )}
    </>
  );
}
