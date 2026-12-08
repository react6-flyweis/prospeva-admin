"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WorkspaceSheetHost } from "@/components/screens/workspace/workspace-sheet";
import type { PageDef } from "@/lib/modules";
import { useGo } from "@/lib/navigation";
import { useAuth } from "@/lib/stores/auth";
import { useUI } from "@/lib/stores/ui";
import { AISheetHost } from "./ai-sheet";
import { PageContent } from "./page-content";
import { PageHead } from "./page-head";
import { RecordSheetHost } from "./record-sheet";
import { RefreshButton } from "./refresh-button";

/**
 * Full-width layout for linked pages (`standalone` in NAV: employer & business approvals, portal connections):
 * signed in like the rest, but outside the dashboard, with no sidebar or search.
 */
export function LinkedShell({ page }: { page: PageDef }) {
  const client = useQueryClient();
  const go = useGo();
  const openAI = useUI((s) => s.openAI);
  const user = useAuth((s) => s.user);

  return (
    <div className="main min-w-0" id="workspace">
      <header className="topbar">
        <Button variant="ghost" onClick={() => go("overview")}>
          <ArrowLeft /> Admin Control
        </Button>
        <b className="mr-auto text-[15px] text-[#10213d]">Prospeva</b>
        <RefreshButton />
        {user?.fullName && <span className="text-sm text-muted-foreground max-[620px]:hidden">{user.fullName}</span>}
      </header>
      <PageHead page={page} onRefresh={() => client.invalidateQueries()} onAI={() => openAI()} />
      <div className="content">
        <PageContent page={page} />
      </div>
      <RecordSheetHost />
      <WorkspaceSheetHost />
      <AISheetHost />
    </div>
  );
}
