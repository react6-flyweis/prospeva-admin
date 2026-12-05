"use client";

import { Panel } from "@/components/common/display";
import { AIScreen } from "@/components/screens/ai-screen";
import { ModuleScreen } from "@/components/screens/module/module-screen";
import { OperationsScreen } from "@/components/screens/operations/operations-screen";
import { OverviewScreen } from "@/components/screens/overview-screen";
import { RestrictionsScreen } from "@/components/screens/restrictions/restrictions-screen";
import { RevenueScreen } from "@/components/screens/revenue/revenue-screen";
import type { PageDef } from "@/lib/modules";

/** Picks the screen for a page. Most pages render through the generic ModuleScreen. */
export function PageContent({ page }: { page: PageDef | undefined }) {
  if (!page)
    return (
      <Panel title="Page not found">
        <p className="empty-state">This page does not exist. Pick a section from the menu.</p>
      </Panel>
    );
  if (page.key === "revenue-settlements") return <RevenueScreen />;
  if (page.key === "account-restrictions") return <RestrictionsScreen />;
  if (page.key === "overview") return <OverviewScreen />;
  if (page.key === "operations") return <OperationsScreen />;
  if (page.key === "prospeva-ai") return <AIScreen />;
  return <ModuleScreen key={page.key} page={page} />;
}
