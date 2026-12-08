"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useShell } from "@/lib/api/queries";
import { pageFromPath, type PageDef } from "@/lib/modules";
import { useEnvironment } from "@/lib/navigation";
import { useAuth } from "@/lib/stores/auth";
import { useUI } from "@/lib/stores/ui";
import { useHydrated } from "@/lib/use-hydrated";
import { ConfigureSheetHost } from "@/components/screens/feature-configure/configure-sheet";
import { WorkspaceSheetHost } from "@/components/screens/workspace/workspace-sheet";
import { AISheetHost } from "./ai-sheet";
import { DEMO_ENABLED } from "@/lib/features";
import { DemoBar } from "./demo-bar";
import { LinkedShell } from "./linked-shell";
import { PageContent } from "./page-content";
import { PageHead } from "./page-head";
import { RecordSheetHost } from "./record-sheet";
import { AppSidebar } from "./sidebar";
import { Topbar } from "./topbar";

/** Client-side auth guard: renders the shell only with a token; otherwise goes to /login. */
export function AdminApp() {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useHydrated();
  const token = useAuth((s) => s.token);

  useEffect(() => {
    if (hydrated && !token) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [hydrated, token, pathname, router]);

  if (!hydrated || !token) return <div className="login-page" aria-busy="true" />;
  const page = pageFromPath(pathname);
  return page?.standalone ? <LinkedShell page={page} /> : <Shell page={page} />;
}

function Shell({ page }: { page: PageDef | undefined }) {
  const client = useQueryClient();
  // Top-bar search text.
  const [query, setQuery] = useState("");
  const openAI = useUI((s) => s.openAI);
  const user = useAuth((s) => s.user);
  const shell = useShell();
  const env = useEnvironment();
  // The page before this one, for the "Back to" link (updated during render when the page changes).
  const [current, setCurrent] = useState(page);
  const [previous, setPrevious] = useState<PageDef | undefined>();
  if (current?.slug !== page?.slug) {
    setPrevious(current);
    setCurrent(page);
  }

  return (
        <SidebarProvider className="app-shell" style={{ "--sidebar-width": "264px" } as React.CSSProperties}>
          <a className="skip-link" href="#workspace">
            Skip to workspace
          </a>
          <AppSidebar page={page} />
          {/* min-w-0: a flex item may not grow past the viewport, so wide tables scroll inside .table-scroll instead of the page. */}
          <SidebarInset className="main min-w-0" id="workspace">
            <Topbar query={query} onQueryChange={setQuery} />
            {DEMO_ENABLED && <DemoBar />}
            <PageHead page={page} previous={previous} onRefresh={() => client.invalidateQueries()} onAI={() => openAI()} />
            <div className="content">
              <PageContent page={page} />
            </div>
            <footer>
              <span>Prospeva Admin Control</span>
              <span>
                {[env, shell.data?.status.label || (shell.isPending ? "connecting" : "")].filter(Boolean).join(" • ")}
              </span>
              <span>{user?.email}</span>
            </footer>
          </SidebarInset>
          <button className="ai-launcher" onClick={() => openAI()}>
            <Sparkles size={18} />
            ProspevaAI
          </button>
          <RecordSheetHost />
          <ConfigureSheetHost />
          <WorkspaceSheetHost />
          <AISheetHost />
        </SidebarProvider>
  );
}
