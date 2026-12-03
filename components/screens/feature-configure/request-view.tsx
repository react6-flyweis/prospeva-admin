"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Status } from "@/components/common/display";
import { endpoints } from "@/lib/api/endpoints";
import type { FcRequest, FcWorkspace } from "@/lib/api/schemas";
import { checklistDefs, fieldDefs, saveAttachment } from "@/lib/feature-configure";

/** A request that is no longer a draft (In review, Completed, Rejected / Returned): read-only. */
export function RequestView({ request: r, workspace }: { request: FcRequest; workspace: FcWorkspace | undefined }) {
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setError(null);
    try {
      saveAttachment(await endpoints.fcAttachment(r.reference));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div>
      <dl>
        <div>
          <dt>Status</dt>
          <dd>
            <Status value={r.status} />
          </dd>
        </div>
        {r.approvalRef && (
          <div>
            <dt>Approval</dt>
            <dd>{r.approvalRef}</dd>
          </div>
        )}
        {fieldDefs(workspace).map((f) => (
          <div key={f.key}>
            <dt>{f.label}</dt>
            <dd className="whitespace-pre-wrap">{r[f.key] || "—"}</dd>
          </div>
        ))}
        {checklistDefs(workspace).map((c) => (
          <div key={c.key}>
            <dt>{c.label}</dt>
            <dd>{r.checklist?.[c.key] ? "Yes" : "No"}</dd>
          </div>
        ))}
        {r.attachment && (
          <div>
            <dt>Attachment</dt>
            <dd>
              <Button type="button" variant="link" className="h-auto p-0" onClick={download}>
                <Download /> {r.attachment.name}
              </Button>
            </dd>
          </div>
        )}
      </dl>
      {error && <p className="form-error">{error}</p>}
      <p className="muted mx-0">
        This request is a review record only. Approval marks it Completed; it does not change the service.
      </p>
    </div>
  );
}
