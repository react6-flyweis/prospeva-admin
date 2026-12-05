"use client";

import { RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextSkeleton } from "@/components/common/skeletons";
import { useOpsHub, useScreen } from "@/lib/api/queries";
import type { PageDef } from "@/lib/modules";

export function PageHead({ page, onRefresh, onAI }: { page: PageDef | undefined; onRefresh: () => void; onAI: () => void }) {
  // Overview and ProspevaAI load their own screen data; the shared cache gives the subtitle for free.
  // Operations Center has its own hub response (not the generic screen shape).
  const isOps = page?.key === "operations";
  const hasScreen = !!page?.key && page.key !== "overview" && page.key !== "prospeva-ai" && !isOps;
  const summary = useScreen(hasScreen ? page.key : null);
  const ops = useOpsHub(isOps);
  const title = page?.name ?? "Page not found";
  const subtitle = page?.key === "overview" ? "Prospeva Control Plane home." : isOps ? (ops.data?.subtitle ?? "") : (summary.data?.subtitle ?? "");
  return (
    <div className="page-head">
      <div>
        <div className="breadcrumbs">
          <span>Admin / {title}</span>
        </div>
        <h1>{title}</h1>
        {(hasScreen && summary.isPending) || (isOps && ops.isPending) ? <TextSkeleton /> : <p>{subtitle}</p>}
      </div>
      <div className="head-actions">
        <Button variant="outline" onClick={onRefresh}>
          <RefreshCw size={16} />
          Refresh
        </Button>
        <Button onClick={onAI}>
          <Sparkles size={16} />
          Ask ProspevaAI
        </Button>
      </div>
    </div>
  );
}
