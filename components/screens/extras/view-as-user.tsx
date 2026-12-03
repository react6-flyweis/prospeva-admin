"use client";

import { ActionList } from "@/components/common/action-list";
import { Status } from "@/components/common/display";
import { ViewAsUserLookup } from "@/components/screens/module/view-as-user";
import { endpoints } from "@/lib/api/endpoints";
import { when } from "../details/detail-row";

/** Under the sessions: the user lookup and ended sessions. */
export function ViewAsUserExtras() {
  return (
    <div className="grid gap-3.5">
      <ViewAsUserLookup />
      <ActionList
        slug="view-as-user"
        listKey="history"
        title="Session history"
        fetch={endpoints.vasHistory}
        rowKey={(s) => s.reference}
        empty="No ended sessions."
        columns={[
          { key: "reference", label: "Session" },
          { key: "staff", label: "Staff member" },
          { key: "viewedAs", label: "Viewed as" },
          { key: "reason", label: "Reason" },
          { key: "caseRef", label: "Case" },
          { key: "startedAt", label: "Started", render: (s) => when(s.startedAt) || "—" },
          { key: "status", label: "Status", render: (s) => <Status value={s.status} /> },
        ]}
      />
    </div>
  );
}
