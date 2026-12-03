"use client";

import { ActionList } from "@/components/common/action-list";
import { DetailsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { endpoints } from "@/lib/api/endpoints";
import { useApiRead } from "@/lib/api/queries";
import { humanize } from "@/lib/modules";
import { when } from "./details/detail-row";

const SLUG = "prospeva-ai";

/** Earlier ProspevaAI conversations: open to reread, or delete. */
export function AIThreads() {
  return (
    <div style={{ marginTop: 14 }}>
      <ActionList
        slug={SLUG}
        listKey="threads"
        title="Recent conversations"
        fetch={() => endpoints.aiThreads()}
        rowKey={(t) => t.id}
        empty="No conversations yet. Pick a capability above to ask ProspevaAI."
        columns={[
          { key: "preview", label: "Conversation", render: (t) => t.preview || "—" },
          { key: "capability", label: "Capability", render: (t) => humanize(t.capability) },
          { key: "messages", label: "Messages" },
          { key: "updatedAt", label: "Last message", render: (t) => when(t.updatedAt) || "—" },
        ]}
        actions={[
          { label: "Open", view: (t) => <ThreadView id={t.id} />, title: (t) => `${humanize(t.capability)} conversation` },
          { label: "Delete", destructive: true, fields: [], title: () => "Delete this conversation?", run: (t) => endpoints.deleteAiThread(t.id) },
        ]}
      />
    </div>
  );
}

function ThreadView({ id }: { id: string }) {
  const res = useApiRead(SLUG, ["thread", id], () => endpoints.aiThread(id));
  if (res.error && !res.data) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!res.data) return <DetailsSkeleton rows={4} label="Loading conversation…" />;
  return (
    <ol className="m-0 grid list-none gap-3 p-0 text-[14px]">
      {res.data.messages.map((m, i) => (
        <li key={i} className={m.role === "user" ? "rounded-md bg-[#f2f5f9] p-3" : "p-3"}>
          <span className="mb-1 block text-[12px] font-bold text-[#445971]">
            {m.role === "user" ? "You" : "ProspevaAI"}
            {m.at && ` · ${when(m.at)}`}
          </span>
          {m.text}
        </li>
      ))}
    </ol>
  );
}
